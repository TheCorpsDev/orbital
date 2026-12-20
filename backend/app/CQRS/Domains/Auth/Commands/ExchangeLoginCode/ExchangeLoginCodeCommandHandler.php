<?php

namespace App\CQRS\Domains\Auth\Commands\ExchangeLoginCode;

use App\Models\User;
use App\Data\Auth\AuthTokenData;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\ValidationException;
use App\CQRS\Domains\Auth\Support\AccessTokens;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Consuma il codice monouso e rilascia un token Sanctum con scadenza.
 */
class ExchangeLoginCodeCommandHandler implements CommandHandlerInterface
{
    /**
     * Scambia il codice con un token di accesso.
     *
     * @param ExchangeLoginCodeCommand $command Codice monouso da consumare.
     *
     * @return AuthTokenData
     */
    public function handle(ExchangeLoginCodeCommand $command): AuthTokenData
    {
        $userId = Cache::pull("auth:login-code:{$command->code}");
        $user = $userId ? User::find($userId) : null;

        if ($user === null) {
            throw ValidationException::withMessages(['code' => trans('auth.login_code_invalid')]);
        }

        return AccessTokens::issue($user, $command->device);
    }
}
