<?php

namespace App\Http\Resources\Api\V1\Tasks;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Colonna della Kanban con il totale dei task e quelli della pagina caricata.
 */
class BoardColumnTasksResource extends JsonResource
{
    /**
     * Trasforma la colonna in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $column = $this->resource['column'];

        return [
            'id' => $column->id,
            'name' => $column->name,
            'category' => $column->category->value,
            'color' => $column->color?->value,
            'total' => $this->resource['total'],
            'tasks' => TaskResource::collection($this->resource['tasks']),
        ];
    }
}
