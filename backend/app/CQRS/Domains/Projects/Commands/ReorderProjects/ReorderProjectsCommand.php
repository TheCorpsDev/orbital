<?php

namespace App\CQRS\Domains\Projects\Commands\ReorderProjects;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che salva l'ordine personale dei progetti (Panoramica › Riordina).
 */
#[BroadcastsChanges(RealtimeTopic::Projects)]
#[CommandHandler(ReorderProjectsCommandHandler::class)]
#[CommandValidator(ReorderProjectsCommandValidator::class)]
readonly class ReorderProjectsCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param list<int> $projectIds Progetti nel nuovo ordine (quelli non indicati restano dopo, nel loro ordine).
     */
    public function __construct(
        public array $projectIds,
    ) {}
}
