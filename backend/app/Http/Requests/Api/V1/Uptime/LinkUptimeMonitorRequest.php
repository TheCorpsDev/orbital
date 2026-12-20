<?php

namespace App\Http\Requests\Api\V1\Uptime;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del collegamento di un monitor: progetto intero oppure null per scollegarlo.
 */
class LinkUptimeMonitorRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'project_id' => ['present', 'nullable', 'integer', 'min:1'],
        ];
    }
}
