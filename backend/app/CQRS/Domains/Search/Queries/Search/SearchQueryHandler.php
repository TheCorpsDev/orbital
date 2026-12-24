<?php

namespace App\CQRS\Domains\Search\Queries\Search;

use App\Models\Task;
use App\Models\Issue;
use App\Models\Project;
use App\Enums\IssueState;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use Illuminate\Database\Eloquent\Builder;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Cerca per testo nei dati locali, pochi risultati per gruppo.
 */
class SearchQueryHandler implements QueryHandlerInterface
{
    /** Risultati per gruppo. */
    private const int PER_GROUP = 5;

    /**
     * Esegue la ricerca.
     *
     * @param SearchQuery $query Testo.
     *
     * @return array<string, list<array<string, mixed>>>
     */
    public function handle(SearchQuery $query): array
    {
        $like = '%' . str_replace(['%', '_'], ['\%', '\_'], $query->term) . '%';
        $visible = fn (Builder $q) => $q->visible();

        return [
            'projects' => Project::visible()
                ->with(['repositories' => fn ($q) => $q->select('id', 'project_id', 'name', 'full_name', 'project_role_id')])
                ->where(fn (Builder $q) => $q->where('name', 'like', $like)->orWhereHas('repositories', fn (Builder $r) => $r->visible()->where('name', 'like', $like)))
                ->orderBy('name')->limit(self::PER_GROUP)->get()
                ->map(fn (Project $p) => [
                    'id' => $p->id, 'title' => $p->name,
                    'meta' => $p->repositories->pluck('full_name')->implode(' · '), 'url' => "/progetti/{$p->id}",
                ])->all(),
            'pull_requests' => PullRequest::query()->open()->with('repository:id,name')->whereHas('repository', $visible)
                ->where(fn (Builder $q) => $q->where('title', 'like', $like)->orWhere('dependency_name', 'like', $like))
                ->latest('opened_at')->limit(self::PER_GROUP)->get()
                ->map(fn (PullRequest $p) => [
                    'id' => $p->id, 'title' => $p->title,
                    'meta' => implode(' · ', array_filter([$p->repository->name, '#' . $p->number, $p->update_type?->value, $p->ci_status->value])),
                    'url' => "/pull-request/{$p->id}", 'update_type' => $p->update_type?->value,
                ])->all(),
            'tasks' => Task::query()->with(['project:id,name', 'area:id,name'])->where('title', 'like', $like)->latest('updated_at')->limit(self::PER_GROUP)->get()
                ->map(fn (Task $t) => [
                    'id' => $t->id, 'title' => $t->title,
                    'meta' => implode(' · ', array_filter([$t->project?->name ?? $t->area?->name, $t->status->label()])),
                    'url' => "/board?task={$t->id}",
                ])->all(),
            // Id espliciti: così MySQL parte dalle più recenti e si ferma alle prime trovate.
            'runs' => WorkflowRun::query()->with('repository:id,name')->whereIn('repository_id', Repository::visible()->pluck('id'))
                ->where(fn (Builder $q) => $q->where('workflow_name', 'like', $like)->orWhere('display_title', 'like', $like)->orWhere('head_branch', 'like', $like))
                ->latest('run_started_at')->limit(self::PER_GROUP)->get()
                ->map(fn (WorkflowRun $r) => [
                    'id' => $r->id, 'title' => "{$r->workflow_name} su {$r->head_branch}",
                    'meta' => $r->repository->name . ' · ' . $r->display_title, 'url' => "/actions/{$r->id}", 'outcome' => $r->outcome(),
                ])->all(),
            'issues' => Issue::query()->with('repository:id,name')->whereHas('repository', $visible)->where('state', IssueState::Open)
                ->where('title', 'like', $like)->latest('github_updated_at')->limit(self::PER_GROUP)->get()
                ->map(fn (Issue $i) => ['id' => $i->id, 'title' => $i->title, 'meta' => $i->repository->name . ' · #' . $i->number, 'url' => $i->html_url])->all(),
        ];
    }
}
