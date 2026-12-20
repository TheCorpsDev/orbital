<?php

namespace App\Http\Resources\Api\V1\GitHub;

use Illuminate\Http\Request;
use App\Data\GitHub\GitHubAppStatusData;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Stato della GitHub App per il frontend.
 *
 * @property GitHubAppStatusData $resource
 */
class GitHubAppStatusResource extends JsonResource
{
    /**
     * Trasforma lo stato in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'configured' => $this->resource->configured,
            'install_url' => $this->resource->installUrl,
            'installations' => InstallationResource::collection($this->resource->installations),
        ];
    }
}
