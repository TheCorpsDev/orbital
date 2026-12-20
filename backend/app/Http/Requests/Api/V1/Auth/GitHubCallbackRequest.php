<?php

namespace App\Http\Requests\Api\V1\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;

/**
 * Parametri del callback OAuth di GitHub. In caso di errore il controller
 * rimanda al frontend invece di rispondere 422, perché la richiesta arriva dal browser.
 */
class GitHubCallbackRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'code' => ['nullable', 'string', 'max:255'],
            'state' => ['nullable', 'string', 'max:255'],
            'error' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * Non interrompe la richiesta: il controller gestisce i parametri mancanti.
     *
     * @param Validator $validator Validatore con gli errori.
     *
     * @return void
     */
    protected function failedValidation(Validator $validator): void {}
}
