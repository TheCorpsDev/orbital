<?php

namespace App\Http\Requests\Api\V1\AI;

use App\Support\BusinessRules;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP della chiave Groq: formato gsk_ seguito da caratteri alfanumerici.
 */
class SaveGroqKeyRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'key' => ['required', 'string', 'max:' . BusinessRules::GROQ_KEY_MAX_LENGTH, 'regex:/^gsk_[A-Za-z0-9]+$/'],
        ];
    }

    /**
     * Messaggi personalizzati.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['key.regex' => trans('ai.key_format')];
    }

    /**
     * Toglie spazi e a capo copiati per errore.
     *
     * @return void
     */
    protected function prepareForValidation(): void
    {
        $this->merge(['key' => trim((string) $this->input('key'))]);
    }
}
