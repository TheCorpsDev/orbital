<?php

namespace App\CQRS\Domains\Auth\Commands\SetupTwoFactor;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che prepara la verifica in due passaggi: nuovo segreto, ancora da confermare.
 */
#[CommandHandler(SetupTwoFactorCommandHandler::class)]
#[CommandValidator(SetupTwoFactorCommandValidator::class)]
readonly class SetupTwoFactorCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente.
     */
    public function __construct(
        public int $userId,
    ) {}
}
