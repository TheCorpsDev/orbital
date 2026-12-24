<?php

namespace App\CQRS\Domains\Actions\Queries\GetWorkflowHealth;

use App\Models\Repository;
use App\Models\WorkflowRun;
use App\Support\BusinessRules;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\JoinClause;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Calcola per ogni coppia progetto/workflow l'ultimo esito e la percentuale di successo.
 */
class GetWorkflowHealthQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query: prima i workflow falliti, poi i meno affidabili.
     *
     * @param GetWorkflowHealthQuery $query Filtro per insieme.
     *
     * @return list<array<string, mixed>>
     */
    public function handle(GetWorkflowHealthQuery $query): array
    {
        $since = now()->subDays(BusinessRules::CI_SUCCESS_WINDOW_DAYS);
        $repositories = Repository::visible()
            ->when($query->groupId, fn (Builder $q, int $id) => $q->whereHas('project.groups', fn (Builder $g) => $g->whereKey($id)))
            ->pluck('name', 'id');

        // I conteggi li fa il database: qui arriva una riga per workflow, non una per esecuzione.
        $totals = WorkflowRun::query()->toBase()
            ->whereIn('repository_id', $repositories->keys())
            ->where('run_started_at', '>=', $since)
            ->groupBy('repository_id', 'workflow_name')
            ->select('repository_id', 'workflow_name')
            ->selectRaw('MAX(run_started_at) as latest_at')
            ->selectRaw('SUM(CASE WHEN status = ? AND conclusion = ? THEN 1 ELSE 0 END) as succeeded', [WorkflowRun::STATUS_COMPLETED, WorkflowRun::CONCLUSION_SUCCESS])
            ->selectRaw(
                'SUM(CASE WHEN status = ? AND conclusion IN (' . implode(', ', array_fill(0, count(WorkflowRun::FAILED_CONCLUSIONS), '?')) . ') THEN 1 ELSE 0 END) as failed',
                [WorkflowRun::STATUS_COMPLETED, ...WorkflowRun::FAILED_CONCLUSIONS],
            );

        $health = WorkflowRun::query()->toBase()
            ->joinSub($totals, 'totals', fn (JoinClause $join) => $join
                ->on('totals.repository_id', '=', 'workflow_runs.repository_id')
                ->on('totals.workflow_name', '=', 'workflow_runs.workflow_name')
                ->on('totals.latest_at', '=', 'workflow_runs.run_started_at'))
            ->orderBy('workflow_runs.repository_id')
            ->orderByDesc('workflow_runs.run_started_at')
            ->orderByDesc('workflow_runs.id')
            ->get(['workflow_runs.id', 'workflow_runs.repository_id', 'workflow_runs.workflow_name', 'workflow_runs.status', 'workflow_runs.conclusion', 'totals.succeeded', 'totals.failed'])
            // Due esecuzioni partite nello stesso secondo: vale la più nuova.
            ->unique(fn (object $run) => $run->repository_id . '|' . $run->workflow_name)
            ->map(function (object $run) use ($repositories): array {
                $completed = (int) $run->succeeded + (int) $run->failed;

                return [
                    'repository_id' => (int) $run->repository_id,
                    'repository' => $repositories[$run->repository_id],
                    'workflow' => (string) $run->workflow_name,
                    'outcome' => WorkflowRun::outcomeOf($run->status, $run->conclusion),
                    'latest_run_id' => (int) $run->id,
                    'success_rate' => $completed > 0 ? (int) round((int) $run->succeeded * 100 / $completed) : null,
                ];
            })
            ->values()
            ->all();

        usort($health, fn (array $a, array $b) => [$a['outcome'] !== 'fail', $a['success_rate'] ?? 100] <=> [$b['outcome'] !== 'fail', $b['success_rate'] ?? 100]);

        return $health;
    }
}
