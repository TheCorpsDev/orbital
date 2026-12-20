<?php

namespace App\CQRS\Domains\Boards\Queries\GetBoards;

use App\Models\Area;
use App\Models\Project;
use App\Models\BoardColumn;
use App\Support\Tasks\Boards;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Restituisce nome e colonne (con il numero di task) della board generale e dei progetti.
 */
class GetBoardsQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param GetBoardsQuery $query Query senza parametri.
     *
     * @return array<string, mixed>
     */
    public function handle(GetBoardsQuery $query): array
    {
        $columns = BoardColumn::query()->withCount('tasks')->orderBy('position')->orderBy('id')->get()->groupBy(fn (BoardColumn $c) => $c->project_id !== null ? 'r' . $c->project_id : ($c->area_id !== null ? 'a' . $c->area_id : 'g'));
        $map = fn ($list) => collect($list)->map(fn (BoardColumn $c) => [
            'id' => $c->id,
            'name' => $c->name,
            'category' => $c->category->value,
            'color' => $c->color?->value,
            'position' => $c->position,
            'tasks_count' => (int) $c->getAttribute('tasks_count'),
        ])->values()->all();

        $projects = Project::visible()->orderBy('name')->get(['id', 'name', 'board_name']);
        $inheriting = $projects->filter(fn (Project $p) => ! $columns->has('r' . $p->id))->count();
        $areas = Area::query()->withCount('tasks')->orderBy('position')->orderBy('id')->get();

        return [
            'general' => [
                'name' => Boards::name(),
                'columns' => $map($columns->get('g', [])),
                'inheriting_projects' => $inheriting,
                'projects_count' => $projects->count(),
            ],
            'projects' => $projects->map(fn (Project $p) => [
                'project_id' => $p->id,
                'project' => $p->name,
                'name' => $p->board_name,
                'own_columns' => $columns->has('r' . $p->id),
                'columns' => $columns->has('r' . $p->id) ? $map($columns->get('r' . $p->id)) : null,
            ])->values()->all(),
            'areas' => $areas->map(fn (Area $a) => [
                'area_id' => $a->id,
                'name' => $a->name,
                'color' => $a->color?->value,
                'is_default' => $a->is_default,
                'tasks_count' => (int) $a->getAttribute('tasks_count'),
                'own_columns' => $columns->has('a' . $a->id),
                'columns' => $columns->has('a' . $a->id) ? $map($columns->get('a' . $a->id)) : null,
            ])->values()->all(),
        ];
    }
}
