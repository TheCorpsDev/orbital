<?php

namespace App\CQRS\Domains\Auth\Commands\LoginWithPassword;

use App\Models\User;
use App\Data\Auth\AuthTokenData;
use App\CQRS\Domains\Auth\Support\AccessTokens;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Rilascia un token Sanctum all'utente le cui credenziali sono state verificate dal validator.
 */
class LoginWithPasswordCommandHandler implements CommandHandlerInterface
{
    /**
     * Crea il token di accesso.
     *
     * @param LoginWithPasswordCommand $command Credenziali già verificate.
     *
     * @return AuthTokenData
     */
    public function handle(LoginWithPasswordCommand $command): AuthTokenData
    {
        $user = User::where('email', $command->email)->firstOrFail();

        return AccessTokens::issue($user, $command->device);
    }
}
