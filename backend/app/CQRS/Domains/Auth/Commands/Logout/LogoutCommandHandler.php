<?php

namespace App\CQRS\Domains\Auth\Commands\Logout;

use App\Models\User;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Revoca il token di accesso corrente dell'utente o tutti i suoi token.
 */
class LogoutCommandHandler implements CommandHandlerInterface
{
    /**
     * Elimina il token indicato, o tutti, tra quelli dell'utente.
     *
     * @param LogoutCommand $command Utente e token da revocare.
     *
     * @return void
     */
    public function handle(LogoutCommand $command): void
    {
        $tokens = User::findOrFail($command->userId)->tokens();

        if (! $command->everywhere) {
            $tokens->whereKey($command->tokenId);
        }

        $tokens->delete();
    }
}
