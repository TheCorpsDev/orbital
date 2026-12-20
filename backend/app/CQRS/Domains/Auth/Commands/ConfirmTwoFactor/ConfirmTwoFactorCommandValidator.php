<?php

namespace App\CQRS\Domains\Auth\Commands\ConfirmTwoFactor;

use App\Models\User;
use App\CQRS\Domains\Auth\Support\TwoFactor;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il codice deve corrispondere al segreto appena creato.
 */
class ConfirmTwoFactorCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica stato e codice.
     *
     * @param object $command Comando ConfirmTwoFactorCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var ConfirmTwoFactorCommand $command */
        $user = User::findOrFail($command->userId);

        if ($user->two_factor_secret === null || $user->hasTwoFactor()) {
            throw ValidationException::withMessages(['two_factor' => trans('auth.two_factor_not_pending')]);
        }

        if (! TwoFactor::verify((string) $user->two_factor_secret, $command->code)) {
            throw ValidationException::withMessages(['code' => trans('auth.two_factor_invalid_code')]);
        }
    }
}
