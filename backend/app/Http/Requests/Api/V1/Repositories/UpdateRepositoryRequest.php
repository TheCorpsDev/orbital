<?php

namespace App\Http\Requests\Api\V1\Repositories;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP dell'aggiornamento di un repository.
 */
class UpdateRepositoryRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'is_followed' => ['sometimes', 'boolean'],
            'group_ids' => ['sometimes', 'array'],
            'group_ids.*' => ['integer', 'distinct', 'exists:groups,id'],
            'project_id' => ['sometimes', 'integer', 'exists:projects,id', 'prohibits:own_project'],
            'own_project' => ['sometimes', 'accepted'],
            'role_id' => ['sometimes', 'integer', 'exists:repository_roles,id'],
        ];
    }
}
