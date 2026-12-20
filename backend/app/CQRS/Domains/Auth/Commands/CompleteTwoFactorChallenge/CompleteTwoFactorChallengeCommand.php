<?php

namespace App\CQRS\Domains\Auth\Commands\CompleteTwoFactorChallenge;

use App\CQRS\Contracts\Attributes\Sensitive;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che completa l'accesso con il codice della verifica in due passaggi.
 */
#[CommandHandler(CompleteTwoFactorChallengeCommandHandler::class)]
#[CommandValidator(CompleteTwoFactorChallengeCommandValidator::class)]
readonly class CompleteTwoFactorChallengeCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $challenge Sfida ricevuta al primo passo dell'accesso.
     * @param string $code Codice dell'app di autenticazione.
     */
    public function __construct(
        #[Sensitive] public string $challenge,
        #[Sensitive] public string $code,
    ) {}
}
