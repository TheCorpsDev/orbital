<?php

namespace App\CQRS\Domains\Groups\Commands\CreateDefaultGroups;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che crea i quattro insiemi predefiniti del design se non esiste ancora nessun insieme.
 */
#[CommandHandler(CreateDefaultGroupsCommandHandler::class)]
readonly class CreateDefaultGroupsCommand implements CommandInterface {}
