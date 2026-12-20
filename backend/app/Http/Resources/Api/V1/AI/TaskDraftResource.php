<?php

namespace App\Http\Resources\Api\V1\AI;

use App\Models\TaskDraft;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Bozza salvata (da Telegram) nello stesso formato della bozza compilata nell'app.
 *
 * @mixin TaskDraft
 */
class TaskDraftResource extends JsonResource
{
    /**
     * Trasforma la risorsa in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'source' => $this->source->value,
            'transcript' => $this->transcript,
            'draft' => $this->payload,
            'expires_at' => $this->expires_at->toIso8601String(),
        ];
    }
}
