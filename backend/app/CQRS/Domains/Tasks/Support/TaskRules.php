<?php

namespace App\CQRS\Domains\Tasks\Support;

use App\Models\Task;
use App\Models\Issue;
use App\Models\BoardColumn;
use App\Models\PullRequest;
use App\Models\TaskActivity;
use App\Enums\TaskActivityType;
use Illuminate\Validation\ValidationException;

/**
 * Regole e operazioni condivise dai comandi dei task.
 */
final class TaskRules
{
    /**
     * Un task appartiene a un progetto oppure a un'area; i collegamenti a PR e issue solo con un progetto.
     *
     * @param int|null $projectId Progetto.
     * @param int|null $areaId Area.
     * @param int|null $pullRequestId PR collegata.
     * @param int|null $issueId Issue collegata.
     *
     * @return void
     */
    public static function checkOwner(?int $projectId, ?int $areaId, ?int $pullRequestId, ?int $issueId): void
    {
        if (($projectId === null) === ($areaId === null)) {
            throw ValidationException::withMessages(['project_id' => trans('boards.project_or_area')]);
        }

        if ($projectId === null) {
            if ($pullRequestId !== null || $issueId !== null) {
                throw ValidationException::withMessages(['link' => trans('boards.area_no_links')]);
            }

            return;
        }

        self::checkLink($projectId, $pullRequestId, $issueId);
    }

    /**
     * Il collegamento deve essere uno solo e appartenere allo stesso progetto.
     *
     * @param int $projectId Progetto del task.
     * @param int|null $pullRequestId PR collegata.
     * @param int|null $issueId Issue collegata.
     *
     * @return void
     */
    public static function checkLink(int $projectId, ?int $pullRequestId, ?int $issueId): void
    {
        if ($pullRequestId !== null && $issueId !== null) {
            throw ValidationException::withMessages(['link' => trans('tasks.one_link')]);
        }

        $belongs = match (true) {
            $pullRequestId !== null => PullRequest::query()->whereKey($pullRequestId)->whereHas('repository', fn ($q) => $q->where('project_id', $projectId))->exists(),
            $issueId !== null => Issue::query()->whereKey($issueId)->whereHas('repository', fn ($q) => $q->where('project_id', $projectId))->exists(),
            default => true,
        };

        if (! $belongs) {
            throw ValidationException::withMessages(['link' => trans('tasks.link_mismatch')]);
        }
    }

    /**
     * Registra un'attività nella cronologia.
     *
     * @param Task $task Task.
     * @param TaskActivityType $type Tipo.
     * @param array<string, mixed> $data Parametri del testo.
     *
     * @return void
     */
    public static function log(Task $task, TaskActivityType $type, array $data = []): void
    {
        TaskActivity::create(['task_id' => $task->id, 'type' => $type, 'data' => $data, 'created_at' => now()]);
    }

    /**
     * Prossima posizione libera in fondo a una colonna.
     *
     * @param int $columnId Colonna della board.
     *
     * @return int
     */
    public static function nextPosition(int $columnId): int
    {
        return (int) Task::query()->where('board_column_id', $columnId)->max('position') + 1;
    }

    /**
     * Attributi che portano un task in una colonna: colonna, stato (il suo significato),
     * posizione in fondo e data di completamento.
     *
     * @param Task|null $task Task attuale (null in creazione).
     * @param BoardColumn $column Colonna di arrivo.
     *
     * @return array<string, mixed>
     */
    public static function placeIn(?Task $task, BoardColumn $column): array
    {
        $done = $column->category->isCompleted();

        return [
            'board_column_id' => $column->id,
            'status' => $column->category,
            'position' => self::nextPosition($column->id),
            'completed_at' => $done ? ($task?->completed_at ?? now()) : null,
        ];
    }
}
