<?php

namespace App\Http\Requests\Api\V1\Boards;

use App\Enums\GroupColor;
use App\Support\BusinessRules;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP di una nuova area o della sua modifica.
 */
class StoreAreaRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $required = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$required, 'string', 'max:' . BusinessRules::BOARD_NAME_MAX_LENGTH],
            'color' => ['sometimes', 'nullable', Rule::enum(GroupColor::class)],
        ];
    }

    /**
     * Toglie gli spazi dal nome.
     *
     * @return void
     */
    protected function prepareForValidation(): void
    {
        if ($this->has('name')) {
            $this->merge(['name' => trim((string) $this->input('name'))]);
        }
    }
}
