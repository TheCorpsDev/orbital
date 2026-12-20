<?php

namespace App\Http\Resources\Api\V1\Repositories;

use App\Models\Repository;
use Illuminate\Http\Request;
use App\Support\Projects\Logos;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\Api\V1\Groups\GroupSummaryResource;

/**
 * Repository con gli insiemi a cui appartiene.
 *
 * @mixin Repository
 */
class RepositoryResource extends JsonResource
{
    /**
     * Trasforma il repository in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'owner' => $this->owner,
            'name' => $this->name,
            'full_name' => $this->full_name,
            'description' => $this->description,
            'is_private' => $this->is_private,
            'is_archived' => $this->is_archived,
            'language' => $this->language,
            'default_branch' => $this->default_branch,
            'html_url' => $this->html_url,
            'pushed_at' => $this->pushed_at?->toIso8601String(),
            'is_followed' => $this->is_followed,
            // Colore, logo e insiemi sono del progetto a cui appartiene il repository.
            'project_id' => $this->project_id,
            'role' => $this->role?->name,
            'role_id' => $this->project_role_id,
            'project' => $this->whenLoaded('project', fn () => $this->project ? ['id' => $this->project->id, 'name' => $this->project->name] : null),
            'color' => $this->relationLoaded('project') ? $this->project?->color?->value : null,
            'logo_url' => $this->relationLoaded('project') && $this->project ? Logos::url($this->project) : null,
            'groups' => $this->relationLoaded('project') && $this->project?->relationLoaded('groups') ? GroupSummaryResource::collection($this->project->groups) : [],
        ];
    }
}
