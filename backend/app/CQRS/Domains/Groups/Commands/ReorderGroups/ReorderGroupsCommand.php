<?php

namespace App\CQRS\Domains\Groups\Commands\ReorderGroups;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che salva il nuovo ordine degli insiemi (trascinamento in Impostazioni).
 */
#[CommandHandler(ReorderGroupsCommandHandler::class)]
#[CommandValidator(ReorderGroupsCommandValidator::class)]
readonly class ReorderGroupsCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param list<int> $groupIds Tutti gli insiemi nel nuovo ordine.
     */
    public function __construct(
        public array $groupIds,
    ) {}
}
