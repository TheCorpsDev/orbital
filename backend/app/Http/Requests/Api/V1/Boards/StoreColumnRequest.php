<?php

namespace App\Http\Requests\Api\V1\Boards;

use App\Enums\GroupColor;
use App\Enums\TaskStatus;
use App\Support\BusinessRules;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP di una nuova colonna.
 */
class StoreColumnRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:' . BusinessRules::BOARD_NAME_MAX_LENGTH],
            'category' => ['required', Rule::enum(TaskStatus::class)],
            'color' => ['sometimes', 'nullable', Rule::enum(GroupColor::class)],
        ];
    }
}
