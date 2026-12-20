<?php

namespace App\CQRS\Domains\Groups\Commands\UpdateGroup;

use App\Models\Group;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il nuovo nome non può coincidere con quello di un altro insieme.
 */
class UpdateGroupCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica l'unicità del nome.
     *
     * @param object $command Comando UpdateGroupCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var UpdateGroupCommand $command */
        if ($command->name === null) {
            return;
        }

        $taken = Group::query()
            ->where('name', $command->name)
            ->whereKeyNot($command->groupId)
            ->exists();

        if ($taken) {
            throw ValidationException::withMessages(['name' => trans('groups.name_taken')]);
        }
    }
}
