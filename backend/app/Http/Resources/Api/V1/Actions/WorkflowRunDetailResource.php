<?php

namespace App\Http\Resources\Api\V1\Actions;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Dettaglio esecuzione: dati dell'esecuzione più job, step e artefatti.
 */
class WorkflowRunDetailResource extends JsonResource
{
    /**
     * Trasforma il dettaglio in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            ...(new WorkflowRunResource($this->resource['run']))->toArray($request),
            'jobs' => $this->resource['jobs'],
            'artifacts' => $this->resource['artifacts'],
        ];
    }
}
