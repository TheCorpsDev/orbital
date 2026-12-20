<?php

namespace App\Http\Resources\Api\V1\AI;

use App\Models\AiSetting;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Impostazioni AI senza la chiave: solo se c'è, le ultime 4 cifre e quando è stata verificata.
 *
 * @mixin AiSetting
 */
class AiSettingsResource extends JsonResource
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
            'voice' => [
                'enabled' => $this->voice_enabled,
                'in_app' => $this->voice_in_app,
                'in_telegram' => $this->voice_in_telegram,
                'language' => $this->voice_language,
            ],
            'groq' => [
                'configured' => $this->hasKey(),
                'last4' => $this->groq_key_last4,
                'verified_at' => $this->groq_key_verified_at?->toIso8601String(),
            ],
        ];
    }
}
