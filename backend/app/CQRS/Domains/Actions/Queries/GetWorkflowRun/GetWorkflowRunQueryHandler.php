<?php

namespace App\CQRS\Domains\Actions\Queries\GetWorkflowRun;

use App\Models\WorkflowRun;
use App\Support\GitHub\GitHubRepositoryClient;
use App\CQRS\Domains\Actions\Support\JobMapper;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Unisce l'esecuzione salvata con job e artefatti letti da GitHub.
 */
class GetWorkflowRunQueryHandler implements QueryHandlerInterface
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
     * @param GetWorkflowRunQuery $query Esecuzione richiesta.
     *
     * @return array<string, mixed>
     */
    public function handle(GetWorkflowRunQuery $query): array
    {
        $run = WorkflowRun::with('repository.installation', 'repository.project.groups')->findOrFail($query->runId);
        ['jobs' => $jobs, 'artifacts' => $artifacts] = $this->github->runDetails($run->repository, $run->github_id);

        return [
            'run' => $run,
            'jobs' => array_map(JobMapper::job(...), $jobs),
            'artifacts' => array_map(fn (array $a) => [
                'id' => (int) $a['id'],
                'name' => (string) $a['name'],
                'size_bytes' => (int) ($a['size_in_bytes'] ?? 0),
                'expired' => (bool) ($a['expired'] ?? false),
            ], $artifacts),
        ];
    }
}
