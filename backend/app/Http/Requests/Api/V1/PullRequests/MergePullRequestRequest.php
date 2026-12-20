<?php

namespace App\Http\Requests\Api\V1\PullRequests;

use App\Enums\MergeMethod;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del merge di una pull request.
 */
class MergePullRequestRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'method' => ['sometimes', Rule::enum(MergeMethod::class)],
            'delete_branch' => ['sometimes', 'boolean'],
        ];
    }
}
