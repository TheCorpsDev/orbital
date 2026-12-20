<?php

namespace App\CQRS\Domains\Groups\Commands\CreateGroup;

use App\Models\Group;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Crea l'insieme nell'ultima posizione.
 */
class CreateGroupCommandHandler implements CommandHandlerInterface
{
    /**
     * Crea l'insieme.
     *
     * @param CreateGroupCommand $command Dati dell'insieme.
     *
     * @return Group
     */
    public function handle(CreateGroupCommand $command): Group
    {
        $group = Group::create([
            'name' => $command->name,
            'color' => $command->color,
            'icon' => $command->icon,
            'description' => $command->description,
            'position' => (int) Group::query()->max('position') + 1,
        ]);

        return $group;
    }
}
