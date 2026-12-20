<?php

namespace App\Http\Resources\Api\V1\GitHub;

use Illuminate\Http\Request;
use App\Models\GitHubInstallation;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Installazione della GitHub App collegata a Orbital.
 *
 * @mixin GitHubInstallation
 */
class InstallationResource extends JsonResource
{
    /**
     * Trasforma l'installazione in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'github_id' => $this->github_id,
            'account_login' => $this->account_login,
            'account_type' => $this->account_type->value,
            'account_avatar_url' => $this->account_avatar_url,
            'repository_selection' => $this->repository_selection->value,
            'suspended' => $this->suspended_at !== null,
            'repositories_count' => $this->whenCounted('repositories'),
            'repositories_synced_at' => $this->repositories_synced_at?->toIso8601String(),
        ];
    }
}
