<?php

namespace App\Http\Requests\Api\V1\Auth;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP di un codice dell'app di autenticazione (ed eventuale sfida).
 */
class TwoFactorCodeRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'regex:/^\d{3}\s?\d{3}$/'],
            'challenge' => [$this->routeIs('auth.two-factor.challenge') ? 'required' : 'prohibited', 'string', 'size:64'],
        ];
    }
}
