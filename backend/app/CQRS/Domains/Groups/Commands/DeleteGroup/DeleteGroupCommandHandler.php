<?php

namespace App\CQRS\Domains\Groups\Commands\DeleteGroup;

use App\Models\Group;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Elimina l'insieme e le sue appartenenze.
 */
class DeleteGroupCommandHandler implements CommandHandlerInterface
{
    /**
     * Elimina l'insieme.
     *
     * @param DeleteGroupCommand $command Insieme da eliminare.
     *
     * @return void
     */
    public function handle(DeleteGroupCommand $command): void
    {
        $group = Group::findOrFail($command->groupId);
        $group->projects()->detach();
        $group->delete();
    }
}
