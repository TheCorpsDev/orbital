<?php

namespace App\CQRS\Domains\Actions\Queries\GetJobLog;

use App\Models\WorkflowRun;
use Carbon\CarbonImmutable;
use App\Support\GitHub\GitHubRepositoryClient;
use App\CQRS\Domains\Actions\Support\JobMapper;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Divide il log del job tra gli step usando i timestamp di ogni riga.
 */
class GetJobLogQueryHandler implements QueryHandlerInterface
{
    /** Righe massime restituite per step (le ultime, dove di solito c'è l'errore). */
    private const int MAX_LINES_PER_STEP = 400;

    /**
     * Crea una nuova istanza.
     *
     * @param GitHubRepositoryClient $github Client dei repository.
     */
    public function __construct(
        private GitHubRepositoryClient $github,
    ) {}

    /**
     * Esegue la query.
     *
     * @param GetJobLogQuery $query Esecuzione e job.
     *
     * @return list<array<string, mixed>>
     */
    public function handle(GetJobLogQuery $query): array
    {
        $run = WorkflowRun::with('repository.installation')->findOrFail($query->runId);
        $job = collect($this->github->runJobs($run->repository, $run->github_id))->firstWhere('id', $query->jobId);
        abort_if($job === null, 404);

        $steps = array_map(fn (array $step) => [
            'number' => (int) $step['number'],
            'name' => (string) $step['name'],
            'outcome' => JobMapper::outcome((string) $step['status'], $step['conclusion'] ?? null),
            'start' => isset($step['started_at']) ? CarbonImmutable::parse($step['started_at']) : null,
            'end' => isset($step['completed_at']) ? CarbonImmutable::parse($step['completed_at']) : null,
            'lines' => [],
        ], $job['steps'] ?? []);

        // GitHub pubblica il log solo a job concluso: prima gli step restano senza righe.
        $log = JobMapper::outcome((string) $job['status'], $job['conclusion'] ?? null) === 'run'
            ? null
            : $this->github->jobLog($run->repository, $query->jobId);

        $lineNumber = 0;
        foreach (preg_split('/\r?\n/', (string) $log) ?: [] as $raw) {
            if ($raw === '') {
                continue;
            }
            $lineNumber++;
            [$time, $text] = $this->split($raw);
            $index = $this->stepFor($steps, $time);
            $steps[$index]['lines'][] = ['n' => $lineNumber, 'text' => $text];
        }

        return array_map(fn (array $step) => [
            'number' => $step['number'],
            'name' => $step['name'],
            'outcome' => $step['outcome'],
            'lines' => array_slice($step['lines'], -self::MAX_LINES_PER_STEP),
        ], $steps);
    }

    /**
     * Separa il timestamp iniziale dal testo della riga.
     *
     * @param string $raw Riga del log.
     *
     * @return array{0: CarbonImmutable|null, 1: string}
     */
    private function split(string $raw): array
    {
        if (preg_match('/^(\d{4}-\d{2}-\d{2}T\S+Z) (.*)$/', $raw, $m) === 1) {
            return [CarbonImmutable::parse($m[1]), $m[2]];
        }

        return [null, $raw];
    }

    /**
     * Indice dello step a cui appartiene una riga (l'ultimo iniziato prima della riga).
     *
     * Gli step saltati non contano: GitHub dà loro come inizio l'ora in cui il job è fallito,
     * e altrimenti si prenderebbero le righe dell'errore lasciando vuoto lo step fallito.
     *
     * @param list<array<string, mixed>> $steps Step del job.
     * @param CarbonImmutable|null $time Orario della riga.
     *
     * @return int
     */
    private function stepFor(array $steps, ?CarbonImmutable $time): int
    {
        $index = 0;

        foreach ($steps as $i => $step) {
            if ($step['outcome'] === 'skip') {
                continue;
            }
            if ($time !== null && $step['start'] !== null && $time->greaterThanOrEqualTo($step['start']->startOfSecond())) {
                $index = $i;
            }
        }

        return $index;
    }
}
