<?php

namespace App\CQRS\Domains\Agents\Commands\RevokeAgentToken;

use App\Models\AgentToken;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * La chiave deve esistere ed essere dell'utente che la revoca.
 */
class RevokeAgentTokenCommandValidator implements ValidatesCommandInterface
{
    /**
     * Controlla la proprietà della chiave.
     *
     * @param object $command Comando RevokeAgentTokenCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var RevokeAgentTokenCommand $command */
        if (! AgentToken::query()->where('user_id', $command->userId)->whereKey($command->tokenId)->exists()) {
            throw (new ModelNotFoundException)->setModel(AgentToken::class, [$command->tokenId]);
        }
    }
}
