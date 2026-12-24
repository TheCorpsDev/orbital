<?php

namespace App\CQRS\Domains\PullRequests\Queries\GetPullRequest;

use App\Models\PullRequest;
use App\Models\WorkflowRun;
use Carbon\CarbonImmutable;
use App\Support\GitHub\DependabotBody;
use Illuminate\Database\Eloquent\Builder;
use App\Support\GitHub\GitHubRepositoryClient;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Legge da GitHub i dati non salvati (check, file, commenti) e li unisce a quelli locali.
 */
class GetPullRequestQueryHandler implements QueryHandlerInterface
{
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
     * @param GetPullRequestQuery $query PR richiesta.
     *
     * @return array<string, mixed>
     */
    public function handle(GetPullRequestQuery $query): array
    {
        $pullRequest = PullRequest::with('repository.installation', 'repository.project.groups')->findOrFail($query->pullRequestId);
        $repository = $pullRequest->repository;
        ['checks' => $checks, 'files' => $files, 'comments' => $comments] = $this->github->pullRequestActivity($repository, $pullRequest->number, $pullRequest->head_sha);
        $body = $pullRequest->is_dependabot ? DependabotBody::parse($pullRequest->body) : ['release_notes' => [], 'compatibility_badge' => null];

        return [
            'pull_request' => $pullRequest,
            'body' => $pullRequest->body,
            'checks' => $this->checks($checks),
            'files' => array_map(fn (array $f) => [
                'filename' => (string) $f['filename'],
                'status' => (string) ($f['status'] ?? 'modified'),
                'additions' => (int) ($f['additions'] ?? 0),
                'deletions' => (int) ($f['deletions'] ?? 0),
            ], $files),
            'comments' => array_map(fn (array $c) => [
                'id' => (int) $c['id'],
                'author' => $c['user']['login'] ?? null,
                'body' => (string) ($c['body'] ?? ''),
                'created_at' => $c['created_at'] ?? null,
            ], $comments),
            'release_notes' => $body['release_notes'],
            'compatibility_badge' => $body['compatibility_badge'],
            'same_update' => $this->sameUpdate($pullRequest),
        ];
    }

    /**
     * Righe "Controlli" della PR, collegate alle esecuzioni salvate con una sola lettura dal database.
     *
     * @param list<array<string, mixed>> $checks Check run di GitHub.
     *
     * @return list<array<string, mixed>>
     */
    private function checks(array $checks): array
    {
        $githubIds = array_map($this->githubRunId(...), $checks);
        $runIds = WorkflowRun::query()->whereIn('github_id', array_values(array_unique(array_filter($githubIds))))->pluck('id', 'github_id');

        return array_map(
            fn (array $check, ?int $githubId): array => $this->check($check, $githubId === null ? null : $runIds->get($githubId)),
            $checks,
            $githubIds,
        );
    }

    /**
     * Esecuzione di GitHub Actions a cui appartiene un check run, ricavata dal suo indirizzo.
     *
     * @param array<string, mixed> $check Check run di GitHub.
     *
     * @return int|null
     */
    private function githubRunId(array $check): ?int
    {
        return preg_match('#/actions/runs/(\d+)#', (string) ($check['details_url'] ?? ''), $m) === 1 ? (int) $m[1] : null;
    }

    /**
     * Riga "Controlli" a partire da un check run.
     *
     * @param array<string, mixed> $check Check run di GitHub.
     * @param int|null $runId Esecuzione salvata a cui appartiene.
     *
     * @return array<string, mixed>
     */
    private function check(array $check, ?int $runId): array
    {
        $started = isset($check['started_at']) ? CarbonImmutable::parse($check['started_at']) : null;
        $completed = isset($check['completed_at']) ? CarbonImmutable::parse($check['completed_at']) : null;

        return [
            'name' => (string) $check['name'],
            'app' => $check['app']['name'] ?? null,
            'status' => (string) $check['status'],
            'conclusion' => $check['conclusion'] ?? null,
            'duration_seconds' => $started && $completed ? (int) $started->diffInSeconds($completed) : null,
            'html_url' => $check['html_url'] ?? null,
            'run_id' => $runId,
        ];
    }

    /**
     * Stessa dipendenza alla stessa versione in altri progetti ("Stesso aggiornamento altrove").
     *
     * @param PullRequest $pullRequest PR di riferimento.
     *
     * @return list<PullRequest>
     */
    private function sameUpdate(PullRequest $pullRequest): array
    {
        if (! $pullRequest->is_dependabot || $pullRequest->dependency_name === null) {
            return [];
        }

        return PullRequest::query()->open()
            ->with('repository')
            ->whereKeyNot($pullRequest->id)
            ->where('dependency_name', $pullRequest->dependency_name)
            ->where('dependency_to', $pullRequest->dependency_to)
            ->whereHas('repository', fn (Builder $q) => $q->visible())
            ->get()
            ->all();
    }
}
