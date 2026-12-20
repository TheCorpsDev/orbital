<?php

namespace App\Http\Requests\Api\V1\Projects;

use App\Enums\MergeMethod;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP della scheda Impostazioni del progetto.
 */
class UpdateProjectSettingsRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'auto_merge' => ['sometimes', 'boolean'],
            'telegram_alerts' => ['sometimes', 'boolean'],
            'group_dependabot' => ['sometimes', 'boolean'],
            'follow_deploy' => ['sometimes', 'boolean'],
            'merge_method' => ['sometimes', Rule::enum(MergeMethod::class)],
            'deploy_workflow' => ['sometimes', 'nullable', 'string', 'max:255'],
            'archived' => ['sometimes', 'boolean'],
        ];
    }
}
