<?php

namespace App\Http\Resources\Api\V1\PullRequests;

use App\Models\PullRequest;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\Api\V1\Projects\RepositorySummaryResource;

/**
 * Pull request con i dati Dependabot.
 *
 * @mixin PullRequest
 */
class PullRequestResource extends JsonResource
{
    /**
     * Trasforma la pull request in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'number' => $this->number,
            'title' => $this->title,
            'author' => $this->author_login,
            'is_dependabot' => $this->is_dependabot,
            'is_draft' => $this->is_draft,
            'state' => $this->state->value,
            'head_ref' => $this->head_ref,
            'base_ref' => $this->base_ref,
            'html_url' => $this->html_url,
            'dependency' => $this->dependency_name,
            'from' => $this->dependency_from,
            'to' => $this->dependency_to,
            'update_type' => $this->update_type?->value,
            'ecosystem' => $this->ecosystem,
            'ci_status' => $this->ci_status->value,
            'mergeable_state' => $this->mergeable_state,
            'ready_to_merge' => $this->isReadyToMerge(),
            'additions' => $this->additions,
            'deletions' => $this->deletions,
            'changed_files' => $this->changed_files,
            'comments_count' => $this->comments_count,
            'labels' => $this->labels ?? [],
            'auto_merge_enabled' => $this->auto_merge_enabled,
            'opened_at' => $this->opened_at?->toIso8601String(),
            'updated_at' => $this->github_updated_at?->toIso8601String(),
            'merged_at' => $this->merged_at?->toIso8601String(),
            'task' => $this->whenLoaded('task', fn () => $this->task ? ['id' => $this->task->id, 'title' => $this->task->title, 'status' => $this->task->status->value] : null),
            'repository' => new RepositorySummaryResource($this->whenLoaded('repository')),
        ];
    }
}
