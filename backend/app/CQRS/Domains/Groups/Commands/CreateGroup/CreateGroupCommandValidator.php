<?php

namespace App\CQRS\Domains\Groups\Commands\CreateGroup;

use App\Models\Group;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il nome di un insieme deve essere unico.
 */
class CreateGroupCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica l'unicità del nome.
     *
     * @param object $command Comando CreateGroupCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var CreateGroupCommand $command */
        if (Group::query()->where('name', $command->name)->exists()) {
            throw ValidationException::withMessages(['name' => trans('groups.name_taken')]);
        }
    }
}
