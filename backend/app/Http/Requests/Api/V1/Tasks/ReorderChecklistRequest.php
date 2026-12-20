<?php

namespace App\Http\Requests\Api\V1\Tasks;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del nuovo ordine della checklist.
 */
class ReorderChecklistRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'item_ids' => ['required', 'array', 'min:1'],
            'item_ids.*' => ['integer', 'distinct', 'min:1'],
        ];
    }
}
