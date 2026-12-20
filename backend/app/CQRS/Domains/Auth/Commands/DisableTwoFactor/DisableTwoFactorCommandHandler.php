<?php

namespace App\CQRS\Domains\Auth\Commands\DisableTwoFactor;

use App\Models\User;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Disattiva la 2FA.
 */
class DisableTwoFactorCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param DisableTwoFactorCommand $command Utente e codice.
     *
     * @return void
     */
    public function handle(DisableTwoFactorCommand $command): void
    {
        $user = User::findOrFail($command->userId);
        $user->update(['two_factor_secret' => null, 'two_factor_confirmed_at' => null]);
    }
}
