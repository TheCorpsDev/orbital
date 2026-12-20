<?php

namespace App\CQRS\Domains\Projects\Commands\SetProjectLogo;

use App\Models\Project;
use App\Support\Projects\Logos;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Salva la nuova immagine, toglie la precedente e aggiorna il progetto.
 */
class SetProjectLogoCommandHandler implements CommandHandlerInterface
{
    /**
     * Imposta il logo.
     *
     * @param SetProjectLogoCommand $command Progetto e immagine.
     *
     * @return Project
     */
    public function handle(SetProjectLogoCommand $command): Project
    {
        $project = Project::findOrFail($command->projectId);
        $previous = $project->logo_path;

        $project->update(['logo_path' => (string) $command->file->store(Logos::folder($project->id), Logos::DISK)]);

        if ($previous !== null) {
            Logos::disk()->delete($previous);
        }

        return $project->load('groups', 'repositories');
    }
}
