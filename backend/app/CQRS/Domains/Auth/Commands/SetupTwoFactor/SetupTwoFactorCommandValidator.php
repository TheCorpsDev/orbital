<?php

namespace App\CQRS\Domains\Auth\Commands\SetupTwoFactor;

use App\Models\User;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Non si rigenera il segreto se la verifica è già attiva.
 */
class SetupTwoFactorCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica lo stato della 2FA.
     *
     * @param object $command Comando SetupTwoFactorCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var SetupTwoFactorCommand $command */
        if (User::findOrFail($command->userId)->hasTwoFactor()) {
            throw ValidationException::withMessages(['two_factor' => trans('auth.two_factor_already_enabled')]);
        }
    }
}
