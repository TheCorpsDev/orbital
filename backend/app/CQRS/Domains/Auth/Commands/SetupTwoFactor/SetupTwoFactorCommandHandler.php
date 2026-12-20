<?php

namespace App\CQRS\Domains\Auth\Commands\SetupTwoFactor;

use App\Models\User;
use App\CQRS\Domains\Auth\Support\TwoFactor;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Salva un nuovo segreto non confermato e restituisce i dati per il QR.
 */
class SetupTwoFactorCommandHandler implements CommandHandlerInterface
{
    /**
     * Prepara la 2FA.
     *
     * @param SetupTwoFactorCommand $command Utente.
     *
     * @return array{secret: string, otpauth_url: string}
     */
    public function handle(SetupTwoFactorCommand $command): array
    {
        $user = User::findOrFail($command->userId);
        $secret = TwoFactor::secret();
        $user->update(['two_factor_secret' => $secret, 'two_factor_confirmed_at' => null]);

        return [
            'secret' => $secret,
            'otpauth_url' => TwoFactor::otpauthUrl($user->github_login ?? $user->email ?? $user->name, $secret),
        ];
    }
}
