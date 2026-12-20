<?php

namespace App\Http\Requests\Api\V1\Groups;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del riordino degli insiemi.
 */
class ReorderGroupsRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'group_ids' => ['required', 'array', 'min:1'],
            'group_ids.*' => ['integer', 'distinct', 'min:1'],
        ];
    }
}
