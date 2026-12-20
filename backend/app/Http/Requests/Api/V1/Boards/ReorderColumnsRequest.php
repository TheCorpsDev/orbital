<?php

namespace App\Http\Requests\Api\V1\Boards;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del nuovo ordine delle colonne.
 */
class ReorderColumnsRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'area_id' => ['nullable', 'integer', 'exists:areas,id', 'prohibits:project_id'],
            'column_ids' => ['required', 'array', 'min:1'],
            'column_ids.*' => ['integer', 'distinct', 'min:1'],
        ];
    }
}
