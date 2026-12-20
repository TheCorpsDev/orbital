<?php

namespace App\Http\Requests\Api\V1\Groups;

use App\Enums\LabelIcon;
use App\Enums\GroupColor;
use App\Support\BusinessRules;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP della modifica di un insieme.
 */
class UpdateGroupRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'string', 'max:' . BusinessRules::GROUP_NAME_MAX_LENGTH],
            'color' => ['sometimes', Rule::enum(GroupColor::class)],
            'icon' => ['sometimes', Rule::enum(LabelIcon::class)],
            'description' => ['sometimes', 'nullable', 'string', 'max:' . BusinessRules::GROUP_DESCRIPTION_MAX_LENGTH],
        ];
    }
}
