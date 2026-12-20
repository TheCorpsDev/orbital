<?php

namespace App\Http\Requests\Api\V1\Auth;

use App\Support\BusinessRules;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP dello scambio del codice monouso con il token.
 */
class ExchangeLoginCodeRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'size:' . BusinessRules::TOKEN_LENGTH],
        ];
    }
}
