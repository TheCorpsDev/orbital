<?php

namespace App\CQRS\Domains\Tasks\Commands\CreateTask;

use App\Models\Task;
use App\Models\Issue;
use App\Models\BoardColumn;
use App\Models\PullRequest;
use App\Support\Tasks\Boards;
use App\Enums\TaskActivityType;
use App\Support\Tasks\BoardOwner;
use App\CQRS\Domains\Tasks\Support\TaskRules;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Crea il task in fondo alla colonna, con checklist e prima attività.
 */
class CreateTaskCommandHandler implements CommandHandlerInterface
{
    /**
     * Crea il task.
     *
     * @param CreateTaskCommand $command Dati del task.
     *
     * @return Task
     */
    public function handle(CreateTaskCommand $command): Task
    {
        $owner = BoardOwner::from($command->projectId, $command->areaId);
        $column = $command->boardColumnId !== null
            ? Boards::resolve($owner, BoardColumn::findOrFail($command->boardColumnId))
            : Boards::columnFor($owner, $command->status);

        $task = Task::create([
            'project_id' => $owner->projectId,
            'area_id' => $owner->areaId,
            'task_group_id' => $command->groupId,
            'title' => $command->title,
            'description' => $command->description,
            'priority' => $command->priority,
            'type' => $command->type,
            'pull_request_id' => $command->pullRequestId,
            'issue_id' => $command->issueId,
            ...TaskRules::placeIn(null, $column),
        ]);

        foreach ($command->checklist as $position => $text) {
            $task->checklist()->create(['text' => $text, 'position' => $position]);
        }

        $this->logCreation($task);

        return $task;
    }

    /**
     * Prima voce della cronologia: indica da cosa è nato il task.
     *
     * @param Task $task Task creato.
     *
     * @return void
     */
    private function logCreation(Task $task): void
    {
        if ($task->pull_request_id !== null) {
            $pr = PullRequest::findOrFail($task->pull_request_id);
            TaskRules::log($task, TaskActivityType::Created, [
                'key' => 'created_from_pr',
                'source' => $pr->is_dependabot ? 'Dependabot' : '',
                'number' => $pr->number,
            ]);

            return;
        }

        if ($task->issue_id !== null) {
            TaskRules::log($task, TaskActivityType::Created, ['key' => 'created_from_issue', 'number' => Issue::findOrFail($task->issue_id)->number]);

            return;
        }

        TaskRules::log($task, TaskActivityType::Created, ['key' => 'created']);
    }
}
