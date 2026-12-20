<?php

namespace App\Http\Requests\Api\V1\GitHub;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del collegamento di un'installazione della GitHub App.
 */
class ConnectInstallationRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'installation_id' => ['required', 'integer', 'min:1'],
        ];
    }
}
