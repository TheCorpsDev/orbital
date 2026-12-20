<?php

namespace App\Http\Requests\Api\V1\Actions;

use App\Support\Pagination;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP della riesecuzione di una o più esecuzioni.
 */
class RerunRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'ids' => ['required', 'array', 'min:1', 'max:' . Pagination::BULK_MAX],
            'ids.*' => ['integer', 'distinct', 'min:1'],
            'failed_only' => ['sometimes', 'boolean'],
        ];
    }
}
