<?php

namespace App\Http\Resources\Api\V1\Projects;

use App\Models\Project;
use Illuminate\Http\Request;
use App\Support\Projects\Logos;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Http\Resources\Api\V1\Groups\GroupSummaryResource;

/**
 * Progetto in forma breve: nome, colore, logo e insiemi (schede, etichette dei task).
 *
 * @mixin Project
 */
class ProjectSummaryResource extends JsonResource
{
    /**
     * Trasforma la risorsa in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'color' => $this->color?->value,
            'logo_url' => Logos::url($this->resource),
            'groups' => GroupSummaryResource::collection($this->whenLoaded('groups')),
        ];
    }
}
