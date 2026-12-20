<?php

namespace App\CQRS\Domains\Projects\Commands\DeleteProject;

use App\Models\Project;
use App\Support\Projects\Projects;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Elimina il progetto: board, task e allegati seguono, logo compreso.
 */
class DeleteProjectCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param DeleteProjectCommand $command Progetto.
     *
     * @return void
     */
    public function handle(DeleteProjectCommand $command): void
    {
        Projects::destroy(Project::findOrFail($command->projectId));
    }
}
