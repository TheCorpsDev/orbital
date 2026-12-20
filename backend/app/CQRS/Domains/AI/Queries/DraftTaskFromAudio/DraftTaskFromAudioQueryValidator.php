<?php

namespace App\CQRS\Domains\AI\Queries\DraftTaskFromAudio;

use App\Models\AiSetting;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\ValidatesQueryInterface;

/**
 * Per trascrivere serve una chiave Groq e l'assistente acceso.
 */
class DraftTaskFromAudioQueryValidator implements ValidatesQueryInterface
{
    /**
     * Verifica le impostazioni AI dell'utente.
     *
     * @param object $query Query DraftTaskFromAudioQuery.
     *
     * @return void
     */
    public function validate(object $query): void
    {
        /** @var DraftTaskFromAudioQuery $query */
        $settings = AiSetting::forUser($query->userId);

        if (! $settings->voice_enabled || ! $settings->hasKey()) {
            throw ValidationException::withMessages(['audio' => trans('ai.no_key_audio')]);
        }
    }
}
