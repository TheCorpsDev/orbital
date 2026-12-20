<?php

namespace App\Support\Tasks;

use App\Enums\TaskType;
use App\Enums\TaskStatus;
use App\Enums\TaskPriority;
use App\CQRS\Domains\Tasks\Commands\CreateTask\CreateTaskCommand;
use App\CQRS\Domains\Tasks\Commands\CreateTaskGroup\CreateTaskGroupCommand;

/**
 * Traduce i dati validati di un task (API dell'app o server MCP) nei comandi del dominio Tasks.
 */
final class TaskPayload
{
    /**
     * Comando di creazione: un task, oppure una copia per progetto se ci sono più progetti.
     *
     * @param array<string, mixed> $data Dati validati con le regole di StoreTaskRequest.
     *
     * @return CreateTaskCommand|CreateTaskGroupCommand
     */
    public static function create(array $data): CreateTaskCommand|CreateTaskGroupCommand
    {
        $checklist = array_values(array_filter(array_map(fn ($item) => trim((string) $item), (array) ($data['checklist'] ?? []))));
        $status = isset($data['status']) ? TaskStatus::from($data['status']) : TaskStatus::Todo;
        $priority = isset($data['priority']) ? TaskPriority::from($data['priority']) : TaskPriority::Medium;
        $type = isset($data['type']) ? TaskType::from($data['type']) : TaskType::Fix;
        $column = isset($data['board_column_id']) ? (int) $data['board_column_id'] : null;

        if (isset($data['project_ids'])) {
            return new CreateTaskGroupCommand(
                projectIds: array_values(array_map('intval', $data['project_ids'])),
                title: trim((string) $data['title']),
                description: $data['description'] ?? null,
                status: $status,
                priority: $priority,
                type: $type,
                checklist: $checklist,
                boardColumnId: $column,
            );
        }

        return new CreateTaskCommand(
            projectId: isset($data['project_id']) ? (int) $data['project_id'] : null,
            title: trim((string) $data['title']),
            description: $data['description'] ?? null,
            status: $status,
            priority: $priority,
            type: $type,
            pullRequestId: isset($data['pull_request_id']) ? (int) $data['pull_request_id'] : null,
            issueId: isset($data['issue_id']) ? (int) $data['issue_id'] : null,
            checklist: $checklist,
            boardColumnId: $column,
            areaId: isset($data['area_id']) ? (int) $data['area_id'] : null,
        );
    }

    /**
     * Modifiche per UpdateTaskCommand, solo con i campi presenti.
     *
     * @param array<string, mixed> $data Dati validati con le regole di UpdateTaskRequest.
     *
     * @return array<string, mixed>
     */
    public static function changes(array $data): array
    {
        $changes = [];

        foreach (['project_id', 'area_id', 'pull_request_id', 'issue_id'] as $key) {
            if (array_key_exists($key, $data)) {
                $changes[$key] = $data[$key] === null ? null : (int) $data[$key];
            }
        }
        if (array_key_exists('title', $data)) {
            $changes['title'] = trim((string) $data['title']);
        }
        if (array_key_exists('description', $data)) {
            $changes['description'] = $data['description'];
        }
        if (isset($data['status'])) {
            $changes['status'] = TaskStatus::from($data['status']);
        }
        if (isset($data['board_column_id'])) {
            $changes['board_column_id'] = (int) $data['board_column_id'];
        }
        if (isset($data['priority'])) {
            $changes['priority'] = TaskPriority::from($data['priority']);
        }
        if (isset($data['type'])) {
            $changes['type'] = TaskType::from($data['type']);
        }

        return $changes;
    }
}
