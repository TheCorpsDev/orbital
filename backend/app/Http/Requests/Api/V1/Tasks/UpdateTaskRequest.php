<?php

namespace App\Http\Requests\Api\V1\Tasks;

use App\Enums\TaskType;
use App\Enums\TaskStatus;
use App\Enums\TaskPriority;
use App\Support\BusinessRules;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP della modifica di un task.
 */
class UpdateTaskRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'project_id' => ['sometimes', 'integer', 'exists:projects,id', 'prohibits:area_id'],
            'area_id' => ['sometimes', 'integer', 'exists:areas,id', 'prohibits:pull_request_id,issue_id'],
            'apply_to_group' => ['sometimes', 'boolean'],
            'title' => ['sometimes', 'string', 'max:' . BusinessRules::TASK_TITLE_MAX_LENGTH],
            'description' => ['sometimes', 'nullable', 'string', 'max:' . BusinessRules::TASK_DESCRIPTION_MAX_LENGTH],
            'status' => ['sometimes', Rule::enum(TaskStatus::class)],
            'board_column_id' => ['sometimes', 'integer', 'exists:board_columns,id'],
            'priority' => ['sometimes', Rule::enum(TaskPriority::class)],
            'type' => ['sometimes', Rule::enum(TaskType::class)],
            'pull_request_id' => ['sometimes', 'nullable', 'integer', 'exists:pull_requests,id'],
            'issue_id' => ['sometimes', 'nullable', 'integer', 'exists:issues,id'],
        ];
    }
}
