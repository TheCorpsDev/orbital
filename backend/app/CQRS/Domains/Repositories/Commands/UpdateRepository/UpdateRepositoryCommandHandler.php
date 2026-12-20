<?php

namespace App\CQRS\Domains\Repositories\Commands\UpdateRepository;

use App\Models\Project;
use App\Models\Repository;
use App\Support\Projects\Projects;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Aggiorna il repository; spostandolo, il progetto lasciato vuoto si elimina da solo.
 */
class UpdateRepositoryCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param UpdateRepositoryCommand $command Modifiche.
     *
     * @return Repository
     */
    public function handle(UpdateRepositoryCommand $command): Repository
    {
        $repository = Repository::findOrFail($command->repositoryId);

        if ($command->isFollowed !== null) {
            $repository->update(['is_followed' => $command->isFollowed]);
        }

        if ($command->ownProject) {
            $target = Project::create(['name' => $repository->name, 'description' => $repository->description, 'position' => (int) Project::query()->max('position') + 1]);
            Projects::move($repository->id, $target, $command->roleId);
        } elseif ($command->projectId !== null) {
            Projects::move($repository->id, Project::findOrFail($command->projectId), $command->roleId);
        } elseif ($command->roleId !== null) {
            $repository->update(['project_role_id' => $command->roleId]);
        }

        if ($command->groupIds !== null) {
            $repository->fresh()?->project?->groups()->sync($command->groupIds);
        }

        return $repository->fresh(['project.groups']) ?? $repository;
    }
}
