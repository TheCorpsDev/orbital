<?php

namespace App\Http\Requests\Api\V1\PullRequests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP di attivazione/disattivazione dell'auto-merge.
 */
class AutoMergeRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return ['enabled' => ['required', 'boolean']];
    }
}
