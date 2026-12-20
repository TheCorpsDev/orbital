<?php

namespace App\Http\Requests\Api\V1\Boards;

use App\Support\BusinessRules;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del nome della board.
 */
class RenameBoardRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'area_id' => ['nullable', 'integer', 'exists:areas,id', 'prohibits:project_id'],
            'name' => ['present', 'nullable', 'string', 'max:' . BusinessRules::BOARD_NAME_MAX_LENGTH],
        ];
    }
}
