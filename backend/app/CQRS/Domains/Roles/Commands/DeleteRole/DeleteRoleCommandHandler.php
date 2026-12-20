<?php

namespace App\CQRS\Domains\Roles\Commands\DeleteRole;

use App\Models\Repository;
use App\Models\RepositoryRole;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Sposta i repository sul ruolo scelto ed elimina il ruolo.
 */
class DeleteRoleCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param DeleteRoleCommand $command Ruolo da eliminare.
     *
     * @return void
     */
    public function handle(DeleteRoleCommand $command): void
    {
        if ($command->moveTo !== null) {
            Repository::withoutEvents(fn () => Repository::query()->where('project_role_id', $command->roleId)->update(['project_role_id' => $command->moveTo]));
        }

        RepositoryRole::query()->whereKey($command->roleId)->delete();
    }
}
