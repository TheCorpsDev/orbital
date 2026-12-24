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
     * Task non completati di ogni progetto, con una sola query.
     *
     * @return array<int, int> Quanti task per id del progetto; manca chi non ne ha.
     */
    public static function openByProject(): array
    {
        return Task::query()->toBase()
            ->whereNotNull('project_id')
            ->whereNotIn('status', TaskStatus::completed())
            ->selectRaw('project_id, COUNT(*) as total')
            ->groupBy('project_id')
            ->pluck('total', 'project_id')
            ->map(fn (mixed $total): int => (int) $total)
            ->all();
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
