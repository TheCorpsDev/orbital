<?php

namespace App\CQRS\Domains\Actions\Queries\ListWorkflowRuns;

use App\Models\Repository;
use App\Models\WorkflowRun;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Query\Builder as QueryBuilder;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Elenca le esecuzioni; filtri: outcome (ok, fail, run), workflow, branch, event, search e latest.
 *
 * Con latest resta solo l'ultima esecuzione conclusa di ogni workflow sul branch principale del repository
 * (lo stesso criterio delle schede dei progetti): con outcome=fail sono i workflow ancora rotti.
 */
class ListWorkflowRunsQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param ListWorkflowRunsQuery $query Filtri.
     *
     * @return Collection<int, WorkflowRun>
     */
    public function handle(ListWorkflowRunsQuery $query): Collection
    {
        $f = $query->filters;

        // Gli id a parte: con la condizione sui repository dentro la query MySQL riordinerebbe tutte le esecuzioni.
        $repositoryIds = Repository::visible()
            ->when($query->repositoryId, fn (Builder $q, int $id) => $q->whereKey($id))
            ->when($query->projectId, fn (Builder $q, int $id) => $q->where('project_id', $id))
            ->when($query->groupId, fn (Builder $q, int $id) => $q->whereHas('project.groups', fn (Builder $g) => $g->whereKey($id)))
            ->pluck('id');

        return WorkflowRun::query()
            ->with('repository.project.groups', 'repository.role')
            ->whereIn('repository_id', $repositoryIds)
            ->when(($f['outcome'] ?? null) === 'ok', fn (Builder $q) => $q->where('conclusion', WorkflowRun::CONCLUSION_SUCCESS))
            ->when(($f['outcome'] ?? null) === 'fail', fn (Builder $q) => $q->whereIn('conclusion', WorkflowRun::FAILED_CONCLUSIONS))
            ->when(($f['outcome'] ?? null) === 'run', fn (Builder $q) => $q->where('status', '!=', WorkflowRun::STATUS_COMPLETED))
            ->when($f['workflow'] ?? null, fn (Builder $q, string $w) => $q->where('workflow_name', $w))
            ->when($f['branch'] ?? null, fn (Builder $q, string $b) => $q->where('head_branch', $b))
            ->when($f['event'] ?? null, fn (Builder $q, string $e) => $q->where('event', $e))
            ->when($f['search'] ?? null, fn (Builder $q, string $s) => $q->where('display_title', 'like', "%{$s}%"))
            ->when(($f['latest'] ?? false) === true, fn (Builder $q) => $this->latestOnly($q))
            ->orderByDesc('run_started_at')
            ->limit($query->limit)
            ->get();
    }

    /**
     * Solo l'ultima esecuzione conclusa di ogni workflow sul branch principale del suo repository.
     *
     * @param Builder<WorkflowRun> $query Esecuzioni da filtrare.
     *
     * @return Builder<WorkflowRun>
     */
    private function latestOnly(Builder $query): Builder
    {
        return $query
            ->where('status', WorkflowRun::STATUS_COMPLETED)
            ->whereHas('repository', fn (Builder $r) => $r->whereColumn('repositories.default_branch', 'workflow_runs.head_branch'))
            ->where('workflow_runs.id', fn (QueryBuilder $latest) => $latest->select('latest.id')
                ->from('workflow_runs as latest')
                ->whereColumn('latest.repository_id', 'workflow_runs.repository_id')
                ->whereColumn('latest.head_branch', 'workflow_runs.head_branch')
                ->whereColumn('latest.workflow_name', 'workflow_runs.workflow_name')
                ->where('latest.status', WorkflowRun::STATUS_COMPLETED)
                ->orderByDesc('latest.run_started_at')
                ->orderByDesc('latest.id')
                ->limit(1));
    }
}
