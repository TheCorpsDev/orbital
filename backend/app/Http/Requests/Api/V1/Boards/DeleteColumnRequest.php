<?php

namespace App\Http\Requests\Api\V1\Boards;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP dell'eliminazione di una colonna.
 */
class DeleteColumnRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return ['move_to' => ['required', 'integer', 'min:1']];
    }
}
