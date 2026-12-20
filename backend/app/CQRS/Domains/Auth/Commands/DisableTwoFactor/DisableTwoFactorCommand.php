<?php

namespace App\CQRS\Domains\Auth\Commands\DisableTwoFactor;

use App\CQRS\Contracts\Attributes\Sensitive;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che disattiva la 2FA, previo codice valido.
 */
#[CommandHandler(DisableTwoFactorCommandHandler::class)]
#[CommandValidator(DisableTwoFactorCommandValidator::class)]
readonly class DisableTwoFactorCommand implements CommandInterface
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
