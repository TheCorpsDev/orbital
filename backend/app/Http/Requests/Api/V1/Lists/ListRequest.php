<?php

namespace App\Http\Requests\Api\V1\Lists;

use App\Support\Pagination;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Filtri HTTP comuni agli elenchi di PR, esecuzioni e issue.
 */
class ListRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'repository_id' => ['sometimes', 'integer', 'min:1'],
            'project_id' => ['sometimes', 'integer', 'min:1'],
            'group_id' => ['sometimes', 'integer', 'min:1'],
            'limit' => ['sometimes', 'integer', 'min:1', 'max:' . Pagination::LIST_MAX],
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'state' => ['sometimes', 'string', 'in:open,closed,merged'],
            'dependabot' => ['sometimes', 'boolean'],
            'update_type' => ['sometimes', 'string', 'in:patch,minor,major'],
            'ci_status' => ['sometimes', 'string', 'in:success,failure,pending,none'],
            'ecosystem' => ['sometimes', 'string', 'max:32'],
            'outcome' => ['sometimes', 'string', 'in:ok,fail,run'],
            'workflow' => ['sometimes', 'string', 'max:255'],
            'branch' => ['sometimes', 'string', 'max:255'],
            'event' => ['sometimes', 'string', 'max:32'],
            'label' => ['sometimes', 'string', 'max:100'],
            'linked' => ['sometimes', 'boolean'],
            'latest' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * Filtri specifici, senza repository, progetto, insieme e limite.
     *
     * @return array<string, mixed>
     */
    public function filters(): array
    {
        $filters = collect($this->validated())->except(['repository_id', 'project_id', 'group_id', 'limit'])->filter(fn ($v) => $v !== null && $v !== '')->all();

        if (array_key_exists('linked', $filters)) {
            $filters['linked'] = filter_var($filters['linked'], FILTER_VALIDATE_BOOLEAN);
        }

        if (array_key_exists('latest', $filters)) {
            $filters['latest'] = filter_var($filters['latest'], FILTER_VALIDATE_BOOLEAN);
        }

        if (array_key_exists('dependabot', $filters)) {
            $filters['dependabot'] = filter_var($filters['dependabot'], FILTER_VALIDATE_BOOLEAN);
        }

        return $filters;
    }
}
