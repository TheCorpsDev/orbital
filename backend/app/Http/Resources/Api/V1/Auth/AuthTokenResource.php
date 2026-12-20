<?php

namespace App\Http\Resources\Api\V1\Auth;

use Illuminate\Http\Request;
use App\Data\Auth\AuthTokenData;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Token di accesso appena rilasciato e utente autenticato.
 *
 * @property AuthTokenData $resource
 */
class AuthTokenResource extends JsonResource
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
            'token' => $this->resource->token,
            'two_factor_challenge' => $this->resource->twoFactorChallenge,
            'user' => $this->resource->token !== null ? new UserResource($this->resource->user) : null,
        ];
    }
}
