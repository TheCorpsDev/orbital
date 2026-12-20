<?php

namespace App\CQRS\Domains\Auth\Commands\ConfirmTwoFactor;

use App\CQRS\Contracts\Attributes\Sensitive;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che attiva la 2FA dopo aver verificato il primo codice.
 */
#[CommandHandler(ConfirmTwoFactorCommandHandler::class)]
#[CommandValidator(ConfirmTwoFactorCommandValidator::class)]
readonly class ConfirmTwoFactorCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente.
     * @param string $code Codice dell'app di autenticazione.
     */
    public function __construct(
        public int $userId,
        #[Sensitive] public string $code,
    ) {}
}
