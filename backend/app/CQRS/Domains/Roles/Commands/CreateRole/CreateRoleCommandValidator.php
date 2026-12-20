<?php

namespace App\CQRS\Domains\Roles\Commands\CreateRole;

use App\Models\RepositoryRole;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il nome del ruolo non deve essere già in uso.
 */
class CreateRoleCommandValidator implements ValidatesCommandInterface
{
    /**
     * Controlla l'unicità del nome (senza distinguere maiuscole e minuscole).
     *
     * @param object $command Comando CreateRoleCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var CreateRoleCommand $command */
        if (RepositoryRole::query()->whereRaw('lower(name) = ?', [mb_strtolower($command->name)])->exists()) {
            throw ValidationException::withMessages(['name' => trans('roles.name_taken')]);
        }
    }
}
