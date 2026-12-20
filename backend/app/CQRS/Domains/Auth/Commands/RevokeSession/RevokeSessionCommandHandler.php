<?php

namespace App\CQRS\Domains\Auth\Commands\RevokeSession;

use App\Models\User;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Revoca il token, solo se appartiene all'utente.
 */
class RevokeSessionCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param RevokeSessionCommand $command Utente e token.
     *
     * @return void
     */
    public function handle(RevokeSessionCommand $command): void
    {
        User::findOrFail($command->userId)->tokens()->whereKey($command->tokenId)->firstOrFail()->delete();
    }
}
