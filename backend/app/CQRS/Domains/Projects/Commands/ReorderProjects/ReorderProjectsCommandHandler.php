<?php

namespace App\CQRS\Domains\Projects\Commands\ReorderProjects;

use App\Models\Project;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Assegna a ogni progetto la posizione ricevuta; gli altri seguono nel loro ordine attuale.
 */
class ReorderProjectsCommandHandler implements CommandHandlerInterface
{
    /**
     * Salva l'ordine.
     *
     * @param ReorderProjectsCommand $command Nuovo ordine.
     *
     * @return void
     */
    public function handle(ReorderProjectsCommand $command): void
    {
        $rest = Project::query()->whereNotIn('id', $command->projectIds)->orderBy('position')->orderBy('id')->pluck('id')->all();

        foreach ([...$command->projectIds, ...$rest] as $position => $projectId) {
            Project::query()->whereKey($projectId)->update(['position' => $position]);
        }
    }
}
