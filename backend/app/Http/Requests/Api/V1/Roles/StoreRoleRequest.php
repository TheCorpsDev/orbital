<?php

namespace App\Http\Requests\Api\V1\Roles;

use App\Enums\LabelIcon;
use App\Enums\GroupColor;
use App\Support\BusinessRules;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP di un nuovo ruolo o della sua modifica.
 */
class StoreRoleRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => [$this->isMethod('post') ? 'required' : 'sometimes', 'string', 'max:' . BusinessRules::ROLE_NAME_MAX_LENGTH],
            'color' => ['sometimes', Rule::enum(GroupColor::class)],
            'icon' => ['sometimes', Rule::enum(LabelIcon::class)],
            'description' => ['sometimes', 'nullable', 'string', 'max:' . BusinessRules::ROLE_DESCRIPTION_MAX_LENGTH],
            'is_main' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * Toglie gli spazi dal nome.
     *
     * @return void
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('name'))) {
            $this->merge(['name' => trim($this->input('name'))]);
        }
    }
}
