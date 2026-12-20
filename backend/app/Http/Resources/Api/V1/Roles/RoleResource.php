<?php

namespace App\Http\Resources\Api\V1\Roles;

use Illuminate\Http\Request;
use App\Models\RepositoryRole;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Ruolo di un repository con il numero di repository che lo usano.
 *
 * @mixin RepositoryRole
 */
class RoleResource extends JsonResource
{
    /**
     * Trasforma il ruolo in array.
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
            'color' => $this->color->value,
            'icon' => $this->icon->value,
            'description' => $this->description,
            'is_main' => $this->is_main,
            'repositories_count' => $this->whenCounted('repositories'),
        ];
    }
}
