<?php

namespace App\Http\Requests\Api\V1\Settings;

use App\Support\BusinessRules;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP delle impostazioni globali.
 */
class UpdateSettingsRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'sync_interval_minutes' => ['sometimes', 'integer', Rule::in(BusinessRules::SYNC_INTERVALS)],
        ];
    }
}
