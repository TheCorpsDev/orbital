<?php

namespace App\CQRS\Domains\Actions\Commands\CancelWorkflowRun;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che annulla un'esecuzione in corso.
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: chiama GitHub e accoda una sincronizzazione, senza scritture.
 */
#[WithoutTransaction]
#[CommandHandler(CancelWorkflowRunCommandHandler::class)]
#[CommandValidator(CancelWorkflowRunCommandValidator::class)]
readonly class CancelWorkflowRunCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $runId Esecuzione (identificativo locale).
     */
    public function __construct(
        public int $runId,
    ) {}
}
