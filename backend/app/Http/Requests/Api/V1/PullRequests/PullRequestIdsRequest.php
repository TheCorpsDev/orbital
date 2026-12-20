<?php

namespace App\Http\Requests\Api\V1\PullRequests;

use App\Support\Pagination;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP delle azioni in blocco sulle pull request.
 */
class PullRequestIdsRequest extends FormRequest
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
            'delete_branch' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * Identificativi come interi.
     *
     * @return list<int>
     */
    public function ids(): array
    {
        return array_values(array_map('intval', (array) $this->validated('ids')));
    }
}
