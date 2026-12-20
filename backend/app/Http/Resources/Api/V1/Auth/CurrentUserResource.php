<?php

namespace App\Http\Resources\Api\V1\Auth;

use Illuminate\Http\Request;
use App\Data\Auth\CurrentUserData;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Utente corrente con lo stato della configurazione iniziale.
 *
 * @property CurrentUserData $resource
 */
class CurrentUserResource extends JsonResource
{
    /**
     * Trasforma i dati in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'user' => new UserResource($this->resource->user),
            'setup' => [
                'has_installation' => $this->resource->hasInstallation,
                'followed_repositories_count' => $this->resource->followedRepositoriesCount,
                'groups_count' => $this->resource->groupsCount,
            ],
        ];
    }
}
