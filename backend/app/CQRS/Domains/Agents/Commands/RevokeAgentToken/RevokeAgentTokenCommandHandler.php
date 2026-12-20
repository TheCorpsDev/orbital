<?php

namespace App\CQRS\Domains\Agents\Commands\RevokeAgentToken;

use App\Models\AgentToken;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Elimina la chiave.
 */
class RevokeAgentTokenCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param RevokeAgentTokenCommand $command Chiave da revocare.
     *
     * @return void
     */
    public function handle(RevokeAgentTokenCommand $command): void
    {
        AgentToken::query()->where('user_id', $command->userId)->whereKey($command->tokenId)->delete();
    }
}
