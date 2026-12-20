<?php

namespace App\CQRS\Domains\Groups\Commands\ReorderGroups;

use App\Models\Group;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Assegna a ogni insieme la posizione ricevuta.
 */
class ReorderGroupsCommandHandler implements CommandHandlerInterface
{
    /**
     * Salva l'ordine.
     *
     * @param ReorderGroupsCommand $command Nuovo ordine.
     *
     * @return void
     */
    public function handle(ReorderGroupsCommand $command): void
    {
        foreach ($command->groupIds as $position => $groupId) {
            Group::query()->whereKey($groupId)->update(['position' => $position]);
        }
    }
}
