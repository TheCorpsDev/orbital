<?php

namespace App\Support\Tasks;

use App\Models\Task;
use App\Enums\TaskStatus;

/**
 * Contatori dei task mostrati fuori dalla board (Panoramica, Dettaglio progetto).
 */
final class TaskCounters
{
    /**
     * Task in corso (colonne con significato "In corso").
     *
     * @return int
     */
    public static function inProgress(): int
    {
        return Task::query()->where('status', TaskStatus::InProgress)->count();
    }

    /**
     * Task non completati di un progetto.
     *
     * @param int $projectId Repository del progetto.
     *
     * @return int
     */
    public static function forProject(int $projectId): int
    {
        return Task::query()->where('project_id', $projectId)->whereNotIn('status', TaskStatus::completed())->count();
    }
}
