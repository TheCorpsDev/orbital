<?php

namespace App\CQRS\Domains\Sync\Commands\SyncProject;

use App\Models\Project;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;
use App\CQRS\Domains\Sync\Commands\SyncRepositoryActivity\SyncRepositoryActivityCommand;

/**
 * Sincronizza uno alla volta i repository seguiti del progetto.
 */
class SyncProjectCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param SyncProjectCommand $command Progetto da sincronizzare.
     *
     * @return int Repository sincronizzati.
     */
    public function handle(SyncProjectCommand $command): int
    {
        $ids = Project::findOrFail($command->projectId)->repositories()->where('is_followed', true)->pluck('id');

        foreach ($ids as $id) {
            CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $id));
        }

        return $ids->count();
    }
}
