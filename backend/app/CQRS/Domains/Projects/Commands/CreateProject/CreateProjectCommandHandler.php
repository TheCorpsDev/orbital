<?php

namespace App\CQRS\Domains\Projects\Commands\CreateProject;

use App\Models\Project;
use App\Support\Projects\Projects;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Crea il progetto in fondo all'elenco e ci sposta i repository indicati.
 */
class CreateProjectCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param CreateProjectCommand $command Dati del progetto.
     *
     * @return Project
     */
    public function handle(CreateProjectCommand $command): Project
    {
        $project = Project::create([
            'name' => $command->name,
            'color' => $command->color,
            'position' => (int) Project::query()->max('position') + 1,
        ]);
        $project->groups()->sync($command->groupIds);

        foreach ($command->repositoryIds as $repositoryId) {
            Projects::move($repositoryId, $project);
        }

        return $project->load('groups', 'repositories');
    }
}
