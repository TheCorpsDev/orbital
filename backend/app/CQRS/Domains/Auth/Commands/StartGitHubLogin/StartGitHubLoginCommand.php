<?php

namespace App\CQRS\Domains\Auth\Commands\StartGitHubLogin;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che avvia il login con GitHub: genera lo state anti-CSRF e l'URL di autorizzazione.
 */
#[CommandHandler(StartGitHubLoginCommandHandler::class)]
readonly class StartGitHubLoginCommand implements CommandInterface {}
