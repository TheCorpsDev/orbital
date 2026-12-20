<?php

namespace App\CQRS\Domains\Boards\Commands\DeleteArea;

use App\Models\Area;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * L'area generica «Idee e attività» non si elimina.
 */
class DeleteAreaCommandValidator implements ValidatesCommandInterface
{
    /**
     * Controlla che l'area non sia quella predefinita.
     *
     * @param object $command Comando DeleteAreaCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var DeleteAreaCommand $command */
        if (Area::findOrFail($command->areaId)->is_default) {
            throw ValidationException::withMessages(['area' => trans('boards.area_default_undeletable')]);
        }
    }
}
