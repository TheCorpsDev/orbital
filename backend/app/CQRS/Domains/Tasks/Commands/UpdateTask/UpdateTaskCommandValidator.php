<?php

namespace App\CQRS\Domains\Tasks\Commands\UpdateTask;

use App\Models\Task;
use App\CQRS\Domains\Tasks\Support\TaskRules;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il collegamento risultante deve restare coerente con il progetto.
 */
class UpdateTaskCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica il collegamento dopo le modifiche.
     *
     * @param object $command Comando UpdateTaskCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var UpdateTaskCommand $command */
        $task = Task::findOrFail($command->taskId);
        $changes = $command->changes;

        $pullRequestId = array_key_exists('pull_request_id', $changes) ? $changes['pull_request_id'] : $task->pull_request_id;
        $issueId = array_key_exists('issue_id', $changes) ? $changes['issue_id'] : $task->issue_id;

        // Come nell'handler: impostare un collegamento toglie l'altro, salvo che arrivino entrambi.
        if (($changes['pull_request_id'] ?? null) !== null && ($changes['issue_id'] ?? null) === null) {
            $issueId = null;
        }
        if (($changes['issue_id'] ?? null) !== null && ($changes['pull_request_id'] ?? null) === null) {
            $pullRequestId = null;
        }

        // Passando a un'area il progetto e i collegamenti si azzerano; passando a un progetto si toglie l'area.
        $areaId = $changes['area_id'] ?? (isset($changes['project_id']) ? null : $task->area_id);
        $projectId = isset($changes['area_id']) ? null : ($changes['project_id'] ?? $task->project_id);
        if ($areaId !== null) {
            [$pullRequestId, $issueId] = [null, null];
        }

        TaskRules::checkOwner($projectId, $areaId, $pullRequestId, $issueId);
    }
}
