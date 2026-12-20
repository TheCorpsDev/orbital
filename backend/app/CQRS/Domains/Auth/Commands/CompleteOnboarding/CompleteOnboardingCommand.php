<?php

namespace App\CQRS\Domains\Auth\Commands\CompleteOnboarding;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che segna come concluso il primo avvio dell'utente.
 */
#[CommandHandler(CompleteOnboardingCommandHandler::class)]
#[CommandValidator(CompleteOnboardingCommandValidator::class)]
readonly class CompleteOnboardingCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente che conclude il primo avvio.
     */
    public function __construct(
        public int $userId,
    ) {}
}
