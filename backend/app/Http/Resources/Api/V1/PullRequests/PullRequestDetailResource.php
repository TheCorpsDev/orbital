<?php

namespace App\Http\Resources\Api\V1\PullRequests;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Dettaglio pull request: dati della PR più controlli, file, commenti e novità.
 */
class PullRequestDetailResource extends JsonResource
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
        $pullRequest = $this->resource['pull_request'];

        return [
            ...(new PullRequestResource($pullRequest))->toArray($request),
            'body' => $this->resource['body'],
            'merge_method' => $pullRequest->repository->merge_method->value,
            'checks' => $this->resource['checks'],
            'files' => $this->resource['files'],
            'comments' => $this->resource['comments'],
            'release_notes' => $this->resource['release_notes'],
            'compatibility_badge' => $this->resource['compatibility_badge'],
            'same_update' => PullRequestResource::collection($this->resource['same_update']),
        ];
    }
}
