<?php

namespace App\Http\Requests\Api\V1\Repositories;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP della selezione in blocco dei repository (Primo avvio).
 */
class SaveRepositorySelectionRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'integer', 'distinct', 'exists:repositories,id'],
            'items.*.is_followed' => ['required', 'boolean'],
            'items.*.group_ids' => ['present', 'array'],
            'items.*.group_ids.*' => ['integer', 'exists:groups,id'],
        ];
    }
}
