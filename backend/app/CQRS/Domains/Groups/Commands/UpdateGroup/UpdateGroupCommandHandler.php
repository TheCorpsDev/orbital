<?php

namespace App\CQRS\Domains\Groups\Commands\UpdateGroup;

use App\Models\Group;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Applica le modifiche all'insieme.
 */
class UpdateGroupCommandHandler implements CommandHandlerInterface
{
    /**
     * Aggiorna l'insieme.
     *
     * @param UpdateGroupCommand $command Modifiche da applicare.
     *
     * @return Group
     */
    public function handle(UpdateGroupCommand $command): Group
    {
        $group = Group::findOrFail($command->groupId);

        $group->fill(array_filter([
            'name' => $command->name,
            'color' => $command->color,
            'icon' => $command->icon,
        ], fn ($value) => $value !== null))->save();

        if ($command->changeDescription) {
            $group->update(['description' => $command->description]);
        }

        return $group;
    }
}
