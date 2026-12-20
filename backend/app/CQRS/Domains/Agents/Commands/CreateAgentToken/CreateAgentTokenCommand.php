<?php

namespace App\CQRS\Domains\Agents\Commands\CreateAgentToken;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che crea una chiave per un agente MCP (Claude Code, Codex…).
 */
#[CommandHandler(CreateAgentTokenCommandHandler::class)]
readonly class CreateAgentTokenCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Proprietario della chiave.
     * @param string $name Nome dell'agente.
     * @param bool $canManageTasks Se l'agente può creare e modificare i task (altrimenti solo lettura).
     */
    public function __construct(
        public int $userId,
        public string $name,
        public bool $canManageTasks = false,
    ) {}
}
