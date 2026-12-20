<?php

namespace App\Http\Requests\Api\V1\Boards;

use App\Enums\GroupColor;
use App\Enums\TaskStatus;
use App\Support\BusinessRules;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP della modifica di una colonna.
 */
class UpdateColumnRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'string', 'min:1', 'max:' . BusinessRules::BOARD_NAME_MAX_LENGTH],
            'category' => ['sometimes', Rule::enum(TaskStatus::class)],
            'color' => ['sometimes', 'nullable', Rule::enum(GroupColor::class)],
        ];
    }
}
