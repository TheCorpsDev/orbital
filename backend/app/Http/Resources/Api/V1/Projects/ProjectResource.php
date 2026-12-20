<?php

namespace App\Http\Resources\Api\V1\Projects;

use App\Models\Project;
use App\Models\Repository;
use Illuminate\Http\Request;
use App\Support\Projects\Logos;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\Api\V1\Tasks\TaskResource;
use App\Http\Resources\Api\V1\Actions\WorkflowRunResource;
use App\Http\Resources\Api\V1\Groups\GroupSummaryResource;
use App\Http\Resources\Api\V1\PullRequests\PullRequestResource;

/**
 * Dettaglio progetto: intestazione, impostazioni, contatori, raggruppamenti e statistiche.
 */
class ProjectResource extends JsonResource
{
    /**
     * Trasforma i dati del progetto in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var Project $project */
        $project = $this->resource['project'];
        // Il repository di codice fa da riferimento per i campi singoli (link, branch, linguaggio).
        $main = $project->repositories->first();

        return [
            'id' => $project->id,
            'name' => $project->name,
            'description' => $project->description ?? $main?->description,
            'color' => $project->color?->value,
            'logo_url' => Logos::url($project),
            'groups' => GroupSummaryResource::collection($project->groups),
            'full_name' => $main?->full_name,
            'owner' => $main?->owner,
            'is_private' => (bool) $main?->is_private,
            'language' => $main?->language,
            'default_branch' => $main?->default_branch,
            'html_url' => $main?->html_url,
            'latest_release' => $main?->latest_release_tag,
            'synced_at' => $project->repositories->max('activity_synced_at')?->toIso8601String(),
            'repositories' => $project->repositories->map(fn (Repository $r) => [
                'id' => $r->id,
                'name' => $r->name,
                'full_name' => $r->full_name,
                'role' => $r->role?->name,
                'role_id' => $r->project_role_id,
                'is_private' => $r->is_private,
                'is_followed' => $r->is_followed,
                'language' => $r->language,
                'default_branch' => $r->default_branch,
                'html_url' => $r->html_url,
                'latest_release' => $r->latest_release_tag,
                'ci' => $this->resource['repository_ci'][$r->id] ?? 'none',
                'synced_at' => $r->activity_synced_at?->toIso8601String(),
                'settings' => [
                    'auto_merge' => $r->auto_merge,
                    'telegram_alerts' => $r->telegram_alerts,
                    'group_dependabot' => $r->group_dependabot,
                    'follow_deploy' => $r->follow_deploy,
                    'merge_method' => $r->merge_method->value,
                    'deploy_workflow' => $r->deploy_workflow,
                    'archived' => $r->archived_in_orbital_at !== null,
                    'followed' => $r->is_followed,
                ],
            ])->values(),
            'ci' => $this->resource['ci'],
            'last_deploy_at' => $this->resource['last_deploy_at'],
            'workflows' => $this->resource['workflows'],
            'counts' => $this->resource['counts'],
            'buckets' => collect($this->resource['buckets'])->map(fn ($items) => PullRequestResource::collection($items))->all(),
            'tasks' => TaskResource::collection($this->resource['tasks']),
            'recent_runs' => WorkflowRunResource::collection($this->resource['recent_runs']),
            'stats' => $this->resource['stats'],
        ];
    }
}
