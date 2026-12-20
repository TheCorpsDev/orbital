<?php

namespace App\CQRS\Domains\Roles\Commands\UpdateRole;

use App\Models\RepositoryRole;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il ruolo deve esistere e il nuovo nome non deve essere già usato da un altro.
 */
class UpdateRoleCommandValidator implements ValidatesCommandInterface
{
    /**
     * Controlla l'unicità del nome.
     *
     * @param object $command Comando UpdateRoleCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var UpdateRoleCommand $command */
        if ($command->name !== null && RepositoryRole::query()->where('id', '!=', $command->roleId)->whereRaw('lower(name) = ?', [mb_strtolower($command->name)])->exists()) {
            throw ValidationException::withMessages(['name' => trans('roles.name_taken')]);
        }
    }
}
