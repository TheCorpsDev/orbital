<?php

namespace App\Http\Requests\Api\V1\Tasks;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP dello spostamento in Kanban.
 */
class MoveTaskRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'board_column_id' => ['required', 'integer', 'exists:board_columns,id'],
            'position' => ['required', 'integer', 'min:0'],
            'before_id' => ['nullable', 'integer'],
            'after_id' => ['nullable', 'integer'],
        ];
    }
}
