<?php

namespace App\Http\Requests\Api\V1\AI;

use App\Support\BusinessRules;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP di una registrazione da trascrivere (formati accettati da Whisper).
 */
class TaskDraftAudioRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'audio' => ['required', 'file', 'max:' . BusinessRules::DICTATION_AUDIO_MAX_KB, 'extensions:webm,ogg,oga,opus,mp3,mp4,m4a,wav,flac'],
            'hint' => ['sometimes', 'nullable', 'string', 'max:' . BusinessRules::DICTATION_MAX_LENGTH],
        ];
    }
}
