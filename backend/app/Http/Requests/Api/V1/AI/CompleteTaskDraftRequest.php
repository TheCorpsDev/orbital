<?php

namespace App\Http\Requests\Api\V1\AI;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del task creato a partire da una bozza.
 */
class CompleteTaskDraftRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'task_id' => ['required', 'integer', 'min:1'],
        ];
    }
}
