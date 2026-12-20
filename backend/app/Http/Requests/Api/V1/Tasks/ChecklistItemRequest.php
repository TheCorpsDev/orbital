<?php

namespace App\Http\Requests\Api\V1\Tasks;

use App\Support\BusinessRules;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP di una voce della checklist (creazione o modifica).
 */
class ChecklistItemRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $required = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'text' => [$required, 'string', 'max:' . BusinessRules::TASK_TITLE_MAX_LENGTH],
            'done' => ['sometimes', 'boolean'],
        ];
    }
}
