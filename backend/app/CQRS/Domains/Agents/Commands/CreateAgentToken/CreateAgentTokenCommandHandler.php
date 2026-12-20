<?php

namespace App\CQRS\Domains\Agents\Commands\CreateAgentToken;

use App\Models\User;
use App\Models\AgentToken;
use App\Support\Agents\AgentTokens;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Genera la chiave: il chiaro torna una sola volta, nel database resta l'impronta.
 */
class CreateAgentTokenCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param CreateAgentTokenCommand $command Dati della chiave.
     *
     * @return array{token: AgentToken, plain: string}
     */
    public function handle(CreateAgentTokenCommand $command): array
    {
        return AgentTokens::create(User::findOrFail($command->userId), $command->name, $command->canManageTasks);
    }
}
