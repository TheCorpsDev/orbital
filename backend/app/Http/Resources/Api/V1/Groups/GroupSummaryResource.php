<?php

namespace App\Http\Resources\Api\V1\Groups;

use App\Models\Group;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Insieme in forma compatta, incluso nei progetti.
 *
 * @mixin Group
 */
class GroupSummaryResource extends JsonResource
{
    /**
     * Trasforma l'insieme in array.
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
        ];
    }
}
