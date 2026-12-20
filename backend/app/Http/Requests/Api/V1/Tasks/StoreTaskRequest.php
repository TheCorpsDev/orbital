<?php

namespace App\Http\Requests\Api\V1\Tasks;

use App\Enums\TaskType;
use App\Enums\TaskStatus;
use App\Enums\TaskPriority;
use App\Support\BusinessRules;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP della creazione di un task.
 */
class StoreTaskRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'project_id' => ['required_without_all:area_id,project_ids', 'nullable', 'integer', 'exists:projects,id'],
            'area_id' => ['nullable', 'integer', 'exists:areas,id', 'prohibits:project_id,project_ids,pull_request_id,issue_id'],
            'project_ids' => ['sometimes', 'array', 'min:2', 'max:' . BusinessRules::TASK_GROUP_MAX_PROJECTS, 'prohibits:project_id,pull_request_id,issue_id'],
            'project_ids.*' => ['integer', 'distinct', 'exists:projects,id'],
            'title' => ['required', 'string', 'max:' . BusinessRules::TASK_TITLE_MAX_LENGTH],
            'description' => ['nullable', 'string', 'max:' . BusinessRules::TASK_DESCRIPTION_MAX_LENGTH],
            'status' => ['sometimes', Rule::enum(TaskStatus::class)],
            'board_column_id' => ['sometimes', 'nullable', 'integer', 'exists:board_columns,id'],
            'priority' => ['sometimes', Rule::enum(TaskPriority::class)],
            'type' => ['sometimes', Rule::enum(TaskType::class)],
            'pull_request_id' => ['nullable', 'integer', 'exists:pull_requests,id'],
            'issue_id' => ['nullable', 'integer', 'exists:issues,id'],
            'checklist' => ['sometimes', 'array', 'max:' . BusinessRules::CHECKLIST_MAX_ITEMS],
            'checklist.*' => ['string', 'max:' . BusinessRules::TASK_TITLE_MAX_LENGTH],
        ];
    }
}
