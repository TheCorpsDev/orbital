<?php

namespace App\CQRS\Domains\Actions\Commands\RerunWorkflowRuns;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che riesegue una o più esecuzioni, per intero o solo i job falliti.
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: ogni run aggiorna la propria riga dopo la riesecuzione: un rollback nasconderebbe run già ripartite su GitHub.
 */
#[WithoutTransaction]
#[CommandHandler(RerunWorkflowRunsCommandHandler::class)]
#[CommandValidator(RerunWorkflowRunsCommandValidator::class)]
readonly class RerunWorkflowRunsCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param list<int> $runIds Esecuzioni (identificativi locali).
     * @param bool $failedOnly Solo i job falliti.
     */
    public function __construct(
        public array $runIds,
        public bool $failedOnly = false,
    ) {}
}
