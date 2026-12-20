<?php

namespace App\Http\Resources\Api\V1\Auth;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Rappresentazione pubblica dell'utente.
 *
 * @mixin User
 */
class UserResource extends JsonResource
{
    /**
     * Trasforma l'utente in array.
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
            'login' => $this->github_login,
            'email' => $this->email,
            'avatar_url' => $this->avatar_url,
            'onboarded' => $this->isOnboarded(),
            'two_factor_enabled' => $this->hasTwoFactor(),
        ];
    }
}
