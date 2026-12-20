<?php

namespace App\CQRS\Domains\Projects\Commands\RemoveProjectLogo;

use App\Models\Project;
use App\Support\Projects\Logos;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Elimina il file del logo e svuota il campo.
 */
class RemoveProjectLogoCommandHandler implements CommandHandlerInterface
{
    /**
     * Toglie il logo.
     *
     * @param RemoveProjectLogoCommand $command Progetto.
     *
     * @return Project
     */
    public function handle(RemoveProjectLogoCommand $command): Project
    {
        $project = Project::findOrFail($command->projectId);

        if ($project->logo_path !== null) {
            Logos::disk()->delete($project->logo_path);
            $project->update(['logo_path' => null]);
        }

        return $project->load('groups', 'repositories');
    }
}
