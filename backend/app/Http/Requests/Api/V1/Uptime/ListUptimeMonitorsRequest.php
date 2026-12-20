<?php

namespace App\Http\Requests\Api\V1\Uptime;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del filtro per progetto dell'elenco dei monitor.
 */
class ListUptimeMonitorsRequest extends FormRequest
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
        ];
    }
}
