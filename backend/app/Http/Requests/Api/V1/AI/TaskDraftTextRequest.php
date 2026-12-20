<?php

namespace App\Http\Requests\Api\V1\AI;

use App\Support\BusinessRules;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del testo dettato nell'app.
 */
class TaskDraftTextRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'text' => ['required', 'string', 'max:' . BusinessRules::DICTATION_MAX_LENGTH],
        ];
    }
}
