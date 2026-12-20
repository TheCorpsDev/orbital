<?php

namespace App\Http\Requests\Api\V1\Projects;

use App\Enums\GroupColor;
use App\Support\BusinessRules;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP di un nuovo progetto o della sua modifica.
 */
class StoreProjectRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $creating = $this->isMethod('post');

        return [
            'name' => [$creating ? 'required' : 'sometimes', 'string', 'max:' . BusinessRules::PROJECT_NAME_MAX_LENGTH],
            'description' => ['sometimes', 'nullable', 'string', 'max:' . BusinessRules::PROJECT_DESCRIPTION_MAX_LENGTH],
            'color' => ['sometimes', 'nullable', Rule::enum(GroupColor::class)],
            'group_ids' => ['sometimes', 'array'],
            'group_ids.*' => ['integer', 'distinct', 'exists:groups,id'],
            'repository_ids' => [$creating ? 'sometimes' : 'prohibited', 'array'],
            'repository_ids.*' => ['integer', 'distinct', 'exists:repositories,id'],
        ];
    }

    /**
     * Toglie gli spazi da nome e descrizione.
     *
     * @return void
     */
    protected function prepareForValidation(): void
    {
        foreach (['name', 'description'] as $key) {
            if (is_string($this->input($key))) {
                $value = trim($this->input($key));
                $this->merge([$key => $key === 'description' && $value === '' ? null : $value]);
            }
        }
    }
}
