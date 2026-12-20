<?php

namespace App\Support\Tasks;

use App\Models\Task;
use Illuminate\Database\Eloquent\Builder;

/**
 * Filtri comuni agli elenchi dei task (board, lista, calendario).
 */
final class TaskFilters
{
    /**
     * Applica i filtri alla query.
     *
     * @param Builder<Task> $query Query dei task.
     * @param array<string, mixed> $filters project_id, area_id, group_id, priority, status, search, più i filtri a scelta multipla
     *                                  project_ids, area_ids, group_ids (tag), priorities, types, statuses.
     *
     * @return Builder<Task>
     */
    public static function apply(Builder $query, array $filters): Builder
    {
        $f = $filters;

        return $query
            ->when($f['project_id'] ?? null, fn (Builder $q, int $id) => $q->where('project_id', $id))
            ->when($f['area_id'] ?? null, fn (Builder $q, int $id) => $q->where('area_id', $id))
            ->when($f['group_id'] ?? null, fn (Builder $q, int $id) => $q->whereHas('project.groups', fn (Builder $g) => $g->whereKey($id)))
            ->when($f['priority'] ?? null, fn (Builder $q, string $p) => $q->where('priority', $p))
            ->when($f['status'] ?? null, fn (Builder $q, string $s) => $q->where('status', $s))
            ->when(($f['project_ids'] ?? []) !== [] || ($f['area_ids'] ?? []) !== [], function (Builder $q) use ($f): void {
                // Progetti e aree scelti insieme: il task appartiene a uno dei due.
                $q->where(function (Builder $o) use ($f): void {
                    $o->when(($f['project_ids'] ?? []) !== [], fn (Builder $w) => $w->whereIn('project_id', $f['project_ids']))
                        ->when(($f['area_ids'] ?? []) !== [], fn (Builder $w) => $w->orWhereIn('area_id', $f['area_ids']));
                });
            })
            ->when(($f['group_ids'] ?? []) !== [], fn (Builder $q) => $q->whereHas('project.groups', fn (Builder $g) => $g->whereKey($f['group_ids'])))
            ->when(($f['priorities'] ?? []) !== [], fn (Builder $q) => $q->whereIn('priority', $f['priorities']))
            ->when(($f['types'] ?? []) !== [], fn (Builder $q) => $q->whereIn('type', $f['types']))
            ->when(($f['statuses'] ?? []) !== [], fn (Builder $q) => $q->whereIn('status', $f['statuses']))
            ->when($f['search'] ?? null, fn (Builder $q, string $s) => $q->where('title', 'like', "%{$s}%"));
    }
}
