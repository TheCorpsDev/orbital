<?php

namespace App\Http\Resources\Api\V1\Projects;

use App\Models\Project;
use App\Models\Repository;
use Illuminate\Http\Request;
use App\Support\Projects\Logos;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\Api\V1\Groups\GroupSummaryResource;

/**
 * Progetto nell'elenco di Impostazioni › Progetti: dati, insiemi e repository con ruolo.
 *
 * @mixin Project
 */
class ProjectListResource extends JsonResource
{
    /**
     * Trasforma la risorsa in array.
     *
     * @param Request $request Richiesta.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'color' => $this->color?->value,
            'logo_url' => Logos::url($this->resource),
            'groups' => GroupSummaryResource::collection($this->whenLoaded('groups')),
            'tasks_count' => $this->whenCounted('tasks'),
            'repositories' => $this->whenLoaded('repositories', fn () => $this->repositories->map(fn (Repository $r) => [
                'id' => $r->id,
                'name' => $r->name,
                'full_name' => $r->full_name,
                'role' => $r->role?->name,
                'role_id' => $r->project_role_id,
                'is_private' => $r->is_private,
                'is_followed' => $r->is_followed,
                'language' => $r->language,
            ])->values()->all()),
        ];
    }
}
