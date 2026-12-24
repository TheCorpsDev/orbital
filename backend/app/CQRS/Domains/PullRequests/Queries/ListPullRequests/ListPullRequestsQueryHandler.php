<?php

namespace App\CQRS\Domains\PullRequests\Queries\ListPullRequests;

use App\Models\PullRequest;
use App\Enums\PullRequestState;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Elenca le pull request; filtri: dependabot, state, update_type, ci_status, ecosystem, search.
 */
class ListPullRequestsQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param ListPullRequestsQuery $query Filtri.
     *
     * @return Collection<int, PullRequest>
     */
    public function handle(ListPullRequestsQuery $query): Collection
    {
        $f = $query->filters;

        return PullRequest::query()
            ->withoutBody()
            ->with('repository.project.groups', 'repository.role', 'task:id,title,status,issue_id,pull_request_id')
            ->whereHas('repository', fn (Builder $q) => $q->visible())
            ->where('state', $f['state'] ?? PullRequestState::Open->value)
            ->when($query->repositoryId, fn (Builder $q, int $id) => $q->where('repository_id', $id))
            ->when($query->projectId, fn (Builder $q, int $id) => $q->whereHas('repository', fn (Builder $r) => $r->where('project_id', $id)))
            ->when($query->groupId, fn (Builder $q, int $id) => $q->whereHas('repository.project.groups', fn (Builder $g) => $g->whereKey($id)))
            ->when(isset($f['dependabot']), fn (Builder $q) => $q->where('is_dependabot', (bool) $f['dependabot']))
            ->when($f['update_type'] ?? null, fn (Builder $q, string $type) => $q->where('update_type', $type))
            ->when($f['ci_status'] ?? null, fn (Builder $q, string $ci) => $q->where('ci_status', $ci))
            ->when($f['ecosystem'] ?? null, fn (Builder $q, string $eco) => $q->where('ecosystem', $eco))
            ->when($f['search'] ?? null, fn (Builder $q, string $s) => $q->where(fn (Builder $w) => $w
                ->where('title', 'like', "%{$s}%")->orWhere('dependency_name', 'like', "%{$s}%")))
            ->orderByDesc('opened_at')
            ->limit($query->limit)
            ->get();
    }
}
