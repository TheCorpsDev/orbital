<?php

namespace App\Http\Resources\Api\V1\Tasks;

use App\Models\Task;
use App\Models\TaskActivity;
use Illuminate\Http\Request;
use App\Models\TaskAttachment;
use App\Support\Projects\Logos;
use App\Models\TaskChecklistItem;
use App\Support\Tasks\Attachments;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\Api\V1\Projects\ProjectSummaryResource;

/**
 * Task della board; checklist e attività solo nel dettaglio.
 *
 * @mixin Task
 */
class TaskResource extends JsonResource
{
    /**
     * Trasforma il task in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'status' => $this->status->value,
            'board_column_id' => $this->board_column_id,
            'priority' => $this->priority->value,
            'type' => $this->type->value,
            'position' => $this->position,
            'completed_at' => $this->completed_at?->toIso8601String(),
            'created_at' => $this->created_at->toIso8601String(),
            'project' => new ProjectSummaryResource($this->whenLoaded('project')),
            'area_id' => $this->area_id,
            'area' => $this->whenLoaded('area', fn () => $this->area ? ['id' => $this->area->id, 'name' => $this->area->name, 'color' => $this->area->color?->value] : null),
            'group' => $this->when($this->resource->getAttribute('group_summary') !== null, fn () => $this->resource->getAttribute('group_summary')),
            'group_tasks' => $this->when($this->resource->relationLoaded('group') && $this->group !== null, fn () => $this->group?->tasks->map(fn ($copy) => [
                'id' => $copy->id,
                'project' => $copy->project ? ['id' => $copy->project->id, 'name' => $copy->project->name, 'color' => $copy->project->color?->value, 'logo_url' => Logos::url($copy->project)] : null,
                'status' => $copy->status->value,
                'column' => $copy->column?->name,
                'column_color' => $copy->column?->color?->value,
            ])->values()->all()),
            'pull_request' => $this->whenLoaded('pullRequest', fn () => $this->pullRequest ? [
                'id' => $this->pullRequest->id, 'number' => $this->pullRequest->number, 'title' => $this->pullRequest->title,
                'state' => $this->pullRequest->state->value, 'ci_status' => $this->pullRequest->ci_status->value,
            ] : null),
            'issue' => $this->whenLoaded('issue', fn () => $this->issue ? [
                'id' => $this->issue->id, 'number' => $this->issue->number, 'title' => $this->issue->title,
            ] : null),
            'checklist_total' => (int) ($this->checklist_count ?? 0),
            'checklist_done' => (int) ($this->checklist_done_count ?? 0),
            'checklist' => $this->whenLoaded('checklist', fn () => $this->checklist->map(fn (TaskChecklistItem $item) => [
                'id' => $item->id, 'text' => $item->text, 'done' => $item->done,
            ])->values()),
            'attachments' => $this->whenLoaded('attachments', fn () => $this->attachments->map(fn (TaskAttachment $file) => [
                'id' => $file->id,
                'name' => $file->name,
                'mime' => $file->mime,
                'size' => $file->size,
                'is_image' => $file->isImage(),
                'url' => Attachments::url($file),
                'created_at' => $file->created_at->toIso8601String(),
            ])->values()),
            'activities' => $this->whenLoaded('activities', fn () => $this->activities->map(fn (TaskActivity $activity) => [
                'id' => $activity->id, 'type' => $activity->type->value, 'text' => $activity->text(),
                'created_at' => $activity->created_at?->toIso8601String(),
            ])->values()),
        ];
    }
}
