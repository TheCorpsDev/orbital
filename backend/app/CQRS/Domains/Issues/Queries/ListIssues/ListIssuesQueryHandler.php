<?php

namespace App\CQRS\Domains\Issues\Queries\ListIssues;

use App\Models\Issue;
use App\Enums\IssueState;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Elenca le issue; filtri: state (default open), label, search.
 */
class ListIssuesQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param ListIssuesQuery $query Filtri.
     *
     * @return Collection<int, Issue>
     */
    public function handle(ListIssuesQuery $query): Collection
    {
        $f = $query->filters;

        return Issue::query()
            ->withoutBody()
            ->with('repository.project.groups', 'repository.role', 'task:id,title,status,issue_id,pull_request_id')
            ->whereHas('repository', fn (Builder $q) => $q->visible())
            ->where('state', $f['state'] ?? IssueState::Open->value)
            ->when($query->repositoryId, fn (Builder $q, int $id) => $q->where('repository_id', $id))
            ->when($query->projectId, fn (Builder $q, int $id) => $q->whereHas('repository', fn (Builder $r) => $r->where('project_id', $id)))
            ->when($query->groupId, fn (Builder $q, int $id) => $q->whereHas('repository.project.groups', fn (Builder $g) => $g->whereKey($id)))
            ->when($f['label'] ?? null, fn (Builder $q, string $l) => $q->whereJsonContains('labels', $l))
            ->when(isset($f['linked']), fn (Builder $q) => $f['linked'] ? $q->has('task') : $q->doesntHave('task'))
            ->when($f['search'] ?? null, fn (Builder $q, string $s) => $q->where('title', 'like', "%{$s}%"))
            ->orderByDesc('github_updated_at')
            ->limit($query->limit)
            ->get();
    }
}
