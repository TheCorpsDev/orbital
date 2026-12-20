<?php

namespace App\Http\Requests\Api\V1\AI;

use App\Support\AI\Languages;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP delle preferenze dell'assistente vocale.
 */
class UpdateAiSettingsRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'voice_enabled' => ['sometimes', 'boolean'],
            'voice_in_app' => ['sometimes', 'boolean'],
            'voice_in_telegram' => ['sometimes', 'boolean'],
            'voice_language' => ['sometimes', 'string', Rule::in(Languages::SUPPORTED)],
        ];
    }
}
