<?php

namespace App\CQRS\Domains\Projects\Queries\GetOverview;

use App\Enums\CiStatus;
use App\Models\Project;
use App\Enums\IssueState;
use App\Enums\UpdateType;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use App\Enums\PullRequestState;
use App\Support\Projects\Logos;
use App\Models\InboxNotification;
use Illuminate\Support\Collection;
use App\Support\Tasks\TaskCounters;
use Illuminate\Database\Eloquent\Builder;
use App\CQRS\Domains\Projects\Support\ProjectStats;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Costruisce i dati della Panoramica per progetto, sommando i repository visibili di ciascuno.
 */
class GetOverviewQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param GetOverviewQuery $query Query senza parametri.
     *
     * @return array<string, mixed>
     */
    public function handle(GetOverviewQuery $query): array
    {
        $open = fn (Builder $q) => $q->where('state', PullRequestState::Open);
        $dependabot = fn (Builder $q) => $q->where('state', PullRequestState::Open)->where('is_dependabot', true);

        $repositories = Repository::visible()
            ->with('project.groups', 'role')
            ->withCount([
                'pullRequests as open_prs' => $open,
                'pullRequests as dependabot_prs' => $dependabot,
                'pullRequests as ready_prs' => fn (Builder $q) => $dependabot($q)
                    ->where('ci_status', CiStatus::Success)
                    ->where(fn (Builder $w) => $w->whereNull('update_type')->orWhere('update_type', '!=', UpdateType::Major)),
                'pullRequests as major_prs' => fn (Builder $q) => $dependabot($q)->where('update_type', UpdateType::Major),
                'issues as open_issues' => fn (Builder $q) => $q->where('state', IssueState::Open),
            ])
            ->orderBy('name')
            ->get();

        $latestRuns = ProjectStats::latestDefaultBranchRuns($repositories->pluck('id')->all());
        $histories = ProjectStats::histories($repositories->pluck('project_id', 'id')->all());

        $openTasks = TaskCounters::openByProject();

        $projects = $repositories->groupBy('project_id')
            ->map(fn (Collection $members, int $projectId) => $this->project($members, $latestRuns, $histories[$projectId] ?? ProjectStats::padded([]), $openTasks[$projectId] ?? 0))
            ->sortBy(fn (array $project) => [$project['position'], mb_strtolower($project['name'])])
            ->values();

        return [
            'last_synced_at' => $repositories->max('activity_synced_at')?->toIso8601String(),
            'kpis' => [
                'ready_prs' => $projects->sum('ready_prs'),
                'failed_workflows' => $projects->where('ci', 'fail')->count(),
                'major_prs' => $projects->sum('major_prs'),
                'tasks_in_progress' => TaskCounters::inProgress(),
            ],
            'counters' => [
                'updates' => PullRequest::query()->open()->where('is_dependabot', true)
                    ->whereHas('repository', fn (Builder $q) => $q->visible())->count(),
                'failed_runs' => $projects->where('ci', 'fail')->count(),
                'unread_notifications' => InboxNotification::query()->whereNull('read_at')->count(),
            ],
            'projects' => $projects->all(),
        ];
    }

    /**
     * Riga della Panoramica per un progetto: somma i contatori dei suoi repository visibili.
     *
     * @param Collection<int, Repository> $members Repository visibili del progetto, con i conteggi.
     * @param Collection<int, WorkflowRun> $latestRuns Ultima esecuzione sul branch principale, per id del repository.
     * @param list<string> $history Barre della cronologia del progetto.
     * @param int $openTasks Task non completati del progetto.
     *
     * @return array<string, mixed>
     */
    private function project(Collection $members, Collection $latestRuns, array $history, int $openTasks): array
    {
        /** @var Project $project */
        $project = $members->first()->project;
        $members = $members->sortByDesc(fn (Repository $r) => (bool) $r->role?->is_main)->values();

        $states = [];
        $lastActivity = null;
        $failedRunId = null;
        $workflow = null;

        foreach ($members as $repository) {
            $latest = $latestRuns->get($repository->id);
            $ci = ProjectStats::ci($latest);
            $states[] = $ci;
            $workflow ??= $latest?->workflow_name;

            if ($ci === 'fail' && $failedRunId === null) {
                $failedRunId = $latest?->id;
                $workflow = $latest?->workflow_name;
            }

            $lastActivity = collect([$lastActivity, $repository->pushed_at, $latest?->run_started_at, $repository->activity_synced_at])->filter()->max();
        }

        $sum = fn (string $key) => $members->sum(fn (Repository $r) => (int) $r->getAttribute($key));

        return [
            'id' => $project->id,
            'position' => $project->position,
            'name' => $project->name,
            'full_name' => $members->first()->full_name,
            'color' => $project->color?->value,
            'logo_url' => Logos::url($project),
            'groups' => $project->groups->map(fn ($g) => ['id' => $g->id, 'name' => $g->name, 'color' => $g->color->value])->values()->all(),
            'repositories' => $members->map(fn (Repository $r) => [
                'id' => $r->id,
                'name' => $r->name,
                'role' => $r->role?->name,
                'role_id' => $r->project_role_id,
                'is_private' => $r->is_private,
            ])->all(),
            'updated_at' => $lastActivity?->toIso8601String(),
            'open_prs' => $sum('open_prs'),
            'dependabot_prs' => $sum('dependabot_prs'),
            'ready_prs' => $sum('ready_prs'),
            'major_prs' => $sum('major_prs'),
            'open_issues' => $sum('open_issues'),
            'open_tasks' => $openTasks,
            'ci' => ProjectStats::worst($states),
            'workflow' => $workflow,
            'failed_run_id' => $failedRunId,
            'history' => $history,
        ];
    }
}
