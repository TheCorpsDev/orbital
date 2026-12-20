<?php

namespace App\CQRS\Domains\Tasks\Commands\CreateTask;

use App\CQRS\Domains\Tasks\Support\TaskRules;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il collegamento a PR o issue deve essere coerente con il progetto.
 */
class CreateTaskCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica il collegamento.
     *
     * @param object $command Comando CreateTaskCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var CreateTaskCommand $command */
        TaskRules::checkOwner($command->projectId, $command->areaId, $command->pullRequestId, $command->issueId);
    }
}
