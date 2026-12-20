<?php

namespace App\CQRS\Domains\Auth\Commands\LoginWithPassword;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Verifica le credenziali: l'utente deve esistere e avere una password impostata e corretta.
 */
class LoginWithPasswordCommandValidator implements ValidatesCommandInterface
{
    /**
     * Rifiuta credenziali errate con un messaggio generico, senza rivelare se l'email esiste.
     *
     * @param object $command Comando LoginWithPasswordCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var LoginWithPasswordCommand $command */
        $user = User::where('email', $command->email)->first();

        // Si calcola sempre un hash, anche se l'utente non esiste, così il tempo non rivela quali email sono registrate.
        $hash = $user?->password ?? Hash::make('inesistente');

        if ($user === null || $user->password === null || ! Hash::check($command->password, $hash)) {
            throw ValidationException::withMessages(['email' => trans('auth.invalid_credentials')]);
        }
    }
}
