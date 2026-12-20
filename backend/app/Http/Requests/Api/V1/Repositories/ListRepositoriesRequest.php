<?php

namespace App\Http\Requests\Api\V1\Repositories;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Filtri HTTP dell'elenco repository.
 */
class ListRepositoriesRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'followed' => ['sometimes', 'boolean'],
            'group_id' => ['sometimes', 'integer', 'min:1'],
        ];
    }
}
