<?php

namespace App\CQRS\Domains\Auth\Commands\CompleteGitHubLogin;

use App\CQRS\Contracts\Attributes\Sensitive;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che conclude il login GitHub: scambia il codice OAuth, verifica l'allowlist
 * e restituisce un codice monouso che il frontend scambierà con il token di accesso.
 */
#[CommandHandler(CompleteGitHubLoginCommandHandler::class)]
#[CommandValidator(CompleteGitHubLoginCommandValidator::class)]
readonly class CompleteGitHubLoginCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $code Codice OAuth restituito da GitHub.
     * @param string $state State ricevuto nel callback, da confrontare con quello in cache.
     */
    public function __construct(
        #[Sensitive] public string $code,
        #[Sensitive] public string $state,
    ) {}
}
