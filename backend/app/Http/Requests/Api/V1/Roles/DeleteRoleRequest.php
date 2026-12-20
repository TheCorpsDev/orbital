<?php

namespace App\Http\Requests\Api\V1\Roles;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP dell'eliminazione di un ruolo.
 */
class DeleteRoleRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'move_to' => ['sometimes', 'nullable', 'integer', 'min:1'],
        ];
    }
}
