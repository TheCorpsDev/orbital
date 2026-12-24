<?php

namespace App\Http\Resources\Api\V1\Tasks;

use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Riepilogo dei task per la Panoramica.
 *
 * @property array{counts: array<string, int>, tasks: array<string, list<Task>>, next: list<Task>} $resource
 */
class TaskSummaryResource extends JsonResource
{
    /**
     * Trasforma il riepilogo in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'counts' => $this->resource['counts'],
            'tasks' => array_map(fn (array $tasks) => TaskResource::collection($tasks), $this->resource['tasks']),
            'next' => TaskResource::collection($this->resource['next']),
        ];
    }
}
