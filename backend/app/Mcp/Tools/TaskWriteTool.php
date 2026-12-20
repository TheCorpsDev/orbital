<?php

namespace App\Mcp\Tools;

use Laravel\Mcp\Response;
use App\Support\Agents\AgentContext;

/**
 * Base degli strumenti che modificano i task: compaiono solo alle chiavi con il permesso sui task.
 */
abstract class TaskWriteTool extends OrbitalTool
{
    /**
     * Registra lo strumento solo per le chiavi che possono gestire i task.
     *
     * @return bool
     */
    public function shouldRegister(): bool
    {
        return AgentContext::canManageTasks();
    }

    /**
     * Errore da restituire se la chiave è in sola lettura (difesa in più oltre a shouldRegister).
     *
     * @return Response|null
     */
    protected function denyIfReadOnly(): ?Response
    {
        return AgentContext::canManageTasks() ? null : Response::error(trans('agents.read_only'));
    }
}
