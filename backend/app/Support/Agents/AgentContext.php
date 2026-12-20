<?php

namespace App\Support\Agents;

use App\Models\AgentToken;
use Illuminate\Http\Request;

/**
 * Permessi della chiave con cui un agente sta chiamando il server MCP, letti dagli strumenti.
 */
final class AgentContext
{
    /** Attributo della richiesta con l'id della chiave. */
    private const string TOKEN_ID = 'agent_token_id';

    /** Attributo della richiesta con il permesso sui task. */
    private const string CAN_MANAGE_TASKS = 'agent_can_manage_tasks';

    /**
     * Memorizza nella richiesta la chiave riconosciuta.
     *
     * @param Request $request Richiesta HTTP al server MCP.
     * @param AgentToken $token Chiave valida.
     *
     * @return void
     */
    public static function set(Request $request, AgentToken $token): void
    {
        $request->attributes->set(self::TOKEN_ID, $token->id);
        $request->attributes->set(self::CAN_MANAGE_TASKS, $token->can_manage_tasks);
    }

    /**
     * Id della chiave della richiesta corrente (per i limiti di frequenza).
     *
     * @return int|null
     */
    public static function tokenId(): ?int
    {
        $id = request()->attributes->get(self::TOKEN_ID);

        return is_int($id) ? $id : null;
    }

    /**
     * La chiave corrente può creare e modificare i task?
     *
     * @return bool
     */
    public static function canManageTasks(): bool
    {
        return request()->attributes->get(self::CAN_MANAGE_TASKS) === true;
    }
}
