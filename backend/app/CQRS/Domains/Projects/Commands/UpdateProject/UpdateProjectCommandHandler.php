<?php

namespace App\CQRS\Domains\Projects\Commands\UpdateProject;

use App\Models\Project;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Salva le modifiche al progetto.
 */
class UpdateProjectCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param UpdateProjectCommand $command Modifiche.
     *
     * @return Project
     */
    public function handle(UpdateProjectCommand $command): Project
    {
        $project = Project::findOrFail($command->projectId);
        $changes = $command->name !== null ? ['name' => $command->name] : [];

        if ($command->changeDescription) {
            $changes['description'] = $command->description;
        }
        if ($command->changeColor) {
            $changes['color'] = $command->color;
        }

        $project->update($changes);

        if ($command->groupIds !== null) {
            $project->groups()->sync($command->groupIds);
        }

        return $project->load('groups', 'repositories');
    }
}
