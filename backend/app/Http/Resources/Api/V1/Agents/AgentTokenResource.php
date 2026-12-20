<?php

namespace App\Http\Resources\Api\V1\Agents;

use App\Models\AgentToken;
use Illuminate\Http\Request;
use App\Support\Agents\AgentTokens;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Chiave di un agente MCP, mai in chiaro: solo prefisso e ultime quattro cifre.
 *
 * @mixin AgentToken
 */
class AgentTokenResource extends JsonResource
{
    /**
     * Trasforma la chiave in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'hint' => AgentTokens::PREFIX . '…' . $this->last_four,
            'can_manage_tasks' => $this->can_manage_tasks,
            'last_used_at' => $this->last_used_at?->toIso8601String(),
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}
