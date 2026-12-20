<?php

namespace App\Http\Requests\Api\V1\Agents;

use App\Support\BusinessRules;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP di una nuova chiave per un agente MCP.
 */
class StoreAgentTokenRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:' . BusinessRules::AGENT_TOKEN_NAME_MAX_LENGTH],
            'can_manage_tasks' => ['sometimes', 'boolean'],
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
