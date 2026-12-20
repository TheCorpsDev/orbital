<?php

namespace App\Http\Resources\Api\V1\Issues;

use App\Models\Issue;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\Api\V1\Projects\RepositorySummaryResource;

/**
 * Issue di un repository.
 *
 * @mixin Issue
 */
class IssueResource extends JsonResource
{
    /**
     * Trasforma la issue in array.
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
            'body' => $this->when($request->routeIs('issues.show'), $this->body),
            'state' => $this->state->value,
            'author' => $this->author_login,
            'labels' => $this->labels ?? [],
            'comments_count' => $this->comments_count,
            'html_url' => $this->html_url,
            'opened_at' => $this->opened_at?->toIso8601String(),
            'updated_at' => $this->github_updated_at?->toIso8601String(),
            'task' => $this->whenLoaded('task', fn () => $this->task ? ['id' => $this->task->id, 'title' => $this->task->title, 'status' => $this->task->status->value] : null),
            'repository' => new RepositorySummaryResource($this->whenLoaded('repository')),
        ];
    }
}
