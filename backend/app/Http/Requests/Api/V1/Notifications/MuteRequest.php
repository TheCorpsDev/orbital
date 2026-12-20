<?php

namespace App\Http\Requests\Api\V1\Notifications;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del silenzio temporaneo: "Per 1 ora", "Fino a domattina" o riattiva.
 */
class MuteRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return ['for' => ['required', 'string', 'in:hour,morning,off']];
    }
}
