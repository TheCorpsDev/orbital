<?php

namespace App\CQRS\Domains\Projects\Queries\GetProject;

use App\Models\Task;
use App\Models\Issue;
use App\Enums\CiStatus;
use App\Models\Project;
use App\Enums\IssueState;
use App\Enums\TaskStatus;
use App\Enums\UpdateType;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use App\Support\BusinessRules;
use App\Support\Tasks\TaskCounters;
use Illuminate\Database\Eloquent\Collection;
use App\CQRS\Domains\Projects\Support\ProjectStats;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Raccoglie i dati del Dettaglio progetto.
 */
class GetProjectQueryHandler implements QueryHandlerInterface
{
    /** Esecuzioni mostrate nel riquadro "Ultime Actions". */
    private const int RECENT_RUNS = 3;

    /**
     * Esegue la query: PR, esecuzioni, issue e task di tutti i repository del progetto.
     *
     * @param GetProjectQuery $query Progetto richiesto.
     *
     * @return array<string, mixed>
     */
    public function handle(GetProjectQuery $query): array
    {
        $project = Project::with(['groups', 'repositories'])->findOrFail($query->projectId);
        $repositories = $project->repositories;
        $ids = $repositories->pluck('id')->all();
        $latestRuns = ProjectStats::latestDefaultBranchRuns($ids);
        $states = $repositories->mapWithKeys(fn (Repository $r) => [$r->id => ProjectStats::ci($latestRuns->get($r->id))]);

        /** @var Collection<int, PullRequest> $open */
        $open = PullRequest::query()->withoutBody()->with('repository.project.groups', 'repository.role')->whereIn('repository_id', $ids)->open()
            ->orderByDesc('opened_at')->get();
        [$dependabot, $others] = $open->partition(fn (PullRequest $pr) => $pr->is_dependabot);

        $since = now()->subDays(BusinessRules::CI_SUCCESS_WINDOW_DAYS);
        // Totale, riuscite e durata media in una sola lettura.
        $completed = WorkflowRun::query()->toBase()->whereIn('repository_id', $ids)
            ->where('status', WorkflowRun::STATUS_COMPLETED)
            ->where('run_started_at', '>=', $since)
            ->whereIn('conclusion', [WorkflowRun::CONCLUSION_SUCCESS, ...WorkflowRun::FAILED_CONCLUSIONS])
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('SUM(CASE WHEN conclusion = ? THEN 1 ELSE 0 END) as successful', [WorkflowRun::CONCLUSION_SUCCESS])
            ->selectRaw('AVG(CASE WHEN conclusion = ? THEN duration_seconds END) as average_duration', [WorkflowRun::CONCLUSION_SUCCESS])
            ->first();
        $total = (int) $completed?->total;
        $lastDeploy = $repositories->map(fn (Repository $r) => $this->lastDeploy($r)?->run_started_at)->filter()->max();

        return [
            'project' => $project,
            'repository_ci' => $states->all(),
            'ci' => ProjectStats::worst($states->values()),
            'last_deploy_at' => $lastDeploy?->toIso8601String(),
            'workflows' => WorkflowRun::query()->whereIn('repository_id', $ids)->distinct()->orderBy('workflow_name')->pluck('workflow_name')->values()->all(),
            'counts' => [
                'pull_requests' => $open->count(),
                'runs' => WorkflowRun::query()->whereIn('repository_id', $ids)->count(),
                'issues' => Issue::query()->whereIn('repository_id', $ids)->where('state', IssueState::Open)->count(),
                'tasks' => TaskCounters::forProject($project->id),
            ],
            'buckets' => [
                // PR aperte a mano (non Dependabot): una sezione a sé, sopra i gruppi degli aggiornamenti.
                'others' => $others->values(),
                'ready' => $dependabot->filter(fn (PullRequest $pr) => $pr->isReadyToMerge())->values(),
                'major' => $dependabot->filter(fn (PullRequest $pr) => $pr->update_type === UpdateType::Major)->values(),
                'pending' => $dependabot->filter(fn (PullRequest $pr) => $pr->update_type !== UpdateType::Major && in_array($pr->ci_status, [CiStatus::Pending, CiStatus::None], true))->values(),
                'failing' => $dependabot->filter(fn (PullRequest $pr) => $pr->update_type !== UpdateType::Major && $pr->ci_status === CiStatus::Failure)->values(),
            ],
            'tasks' => Task::query()->where('project_id', $project->id)->whereNotIn('status', TaskStatus::completed())
                ->with('pullRequest:id,number,title,state,ci_status', 'issue:id,number,title')
                ->orderBy('position')
                ->limit(self::RECENT_RUNS)->get(),
            'recent_runs' => WorkflowRun::query()->with('repository.project', 'repository.role')->whereIn('repository_id', $ids)->orderByDesc('run_started_at')->limit(self::RECENT_RUNS)->get(),
            'stats' => [
                'success_rate' => $total > 0 ? (int) round((int) $completed->successful * 100 / $total) : null,
                'avg_duration_seconds' => $total > 0 ? (int) round((float) $completed->average_duration) : null,
                'security_alerts' => $repositories->sum(fn (Repository $r) => (int) $r->security_alerts_count) ?: null,
                'language' => $repositories->first()?->language,
            ],
        ];
    }

    /**
     * Ultimo deploy riuscito: workflow scelto nelle impostazioni o, in mancanza, uno che contiene "deploy".
     *
     * @param Repository $repository Repository del progetto.
     *
     * @return WorkflowRun|null
     */
    private function lastDeploy(Repository $repository): ?WorkflowRun
    {
        $query = $repository->workflowRuns()
            ->where('conclusion', WorkflowRun::CONCLUSION_SUCCESS)
            ->orderByDesc('run_started_at');

        return $repository->deploy_workflow
            ? $query->where('workflow_name', $repository->deploy_workflow)->first()
            : $query->where('workflow_name', 'like', '%deploy%')->first();
    }
}
