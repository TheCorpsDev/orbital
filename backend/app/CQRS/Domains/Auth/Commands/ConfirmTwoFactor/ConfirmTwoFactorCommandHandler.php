<?php

namespace App\CQRS\Domains\Auth\Commands\ConfirmTwoFactor;

use App\Models\User;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Conferma la 2FA.
 */
class ConfirmTwoFactorCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param ConfirmTwoFactorCommand $command Utente e codice.
     *
     * @return void
     */
    public function handle(ConfirmTwoFactorCommand $command): void
    {
        $user = User::findOrFail($command->userId);
        $user->update(['two_factor_confirmed_at' => now()]);
    }
}
