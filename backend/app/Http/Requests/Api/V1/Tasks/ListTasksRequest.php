<?php

namespace App\Http\Requests\Api\V1\Tasks;

use App\Enums\TaskType;
use App\Enums\TaskStatus;
use App\Enums\TaskPriority;
use App\Support\Pagination;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Filtri HTTP della board.
 */
class ListTasksRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'project_id' => ['sometimes', 'integer', 'min:1'],
            'area_id' => ['sometimes', 'integer', 'min:1'],
            'group_id' => ['sometimes', 'integer', 'min:1'],
            'priority' => ['sometimes', Rule::enum(TaskPriority::class)],
            'status' => ['sometimes', Rule::enum(TaskStatus::class)],
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'project_ids' => ['sometimes', 'array'],
            'project_ids.*' => ['integer', 'min:1'],
            'area_ids' => ['sometimes', 'array'],
            'area_ids.*' => ['integer', 'min:1'],
            'group_ids' => ['sometimes', 'array'],
            'group_ids.*' => ['integer', 'min:1'],
            'priorities' => ['sometimes', 'array'],
            'priorities.*' => [Rule::enum(TaskPriority::class)],
            'types' => ['sometimes', 'array'],
            'types.*' => [Rule::enum(TaskType::class)],
            'statuses' => ['sometimes', 'array'],
            'statuses.*' => [Rule::enum(TaskStatus::class)],
            'limit' => ['sometimes', 'integer', 'min:1', 'max:' . Pagination::LIST_MAX],
            'offset' => ['sometimes', 'integer', 'min:0'],
        ];
    }
}
