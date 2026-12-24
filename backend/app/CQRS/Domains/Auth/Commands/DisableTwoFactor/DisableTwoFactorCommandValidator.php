<?php

namespace App\CQRS\Domains\Auth\Commands\DisableTwoFactor;

use App\Models\User;
use App\CQRS\Domains\Auth\Support\TwoFactor;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Serve la 2FA attiva e un codice valido.
 */
class DisableTwoFactorCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica stato e codice.
     *
     * @param object $command Comando DisableTwoFactorCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var DisableTwoFactorCommand $command */
        $user = User::findOrFail($command->userId);

        if (! $user->hasTwoFactor()) {
            throw ValidationException::withMessages(['two_factor' => trans('auth.two_factor_not_enabled')]);
        }

        if (! TwoFactor::verifyOnce($user->id, (string) $user->two_factor_secret, $command->code)) {
            throw ValidationException::withMessages(['code' => trans('auth.two_factor_invalid_code')]);
        }
    }
}
