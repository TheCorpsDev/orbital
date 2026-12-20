<?php

namespace App\CQRS\Domains\Roles\Commands\DeleteRole;

use App\Models\RepositoryRole;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il ruolo principale non si elimina; se è in uso serve un altro ruolo che riceva i repository.
 */
class DeleteRoleCommandValidator implements ValidatesCommandInterface
{
    /**
     * Controlla le regole di eliminazione.
     *
     * @param object $command Comando DeleteRoleCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var DeleteRoleCommand $command */
        $role = RepositoryRole::findOrFail($command->roleId);

        if ($role->is_main) {
            throw ValidationException::withMessages(['role' => trans('roles.main_undeletable')]);
        }

        if (! $role->repositories()->exists()) {
            return;
        }

        if ($command->moveTo === null) {
            throw ValidationException::withMessages(['move_to' => trans('roles.move_required')]);
        }

        if ($command->moveTo === $role->id || ! RepositoryRole::query()->whereKey($command->moveTo)->exists()) {
            throw ValidationException::withMessages(['move_to' => trans('roles.move_invalid')]);
        }
    }
}
