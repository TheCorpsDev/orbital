<?php

namespace App\CQRS\Domains\Boards\Commands\CreateColumn;

use App\Support\Tasks\Boards;
use App\Support\Tasks\BoardOwner;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Regole di dominio: Comando che aggiunge una colonna in fondo alla board generale o di un progetto personalizzato.
 */
class CreateColumnCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica le regole.
     *
     * @param object $command Comando CreateColumnCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var CreateColumnCommand $command */
        $owner = BoardOwner::from($command->projectId, $command->areaId);
        if (! $owner->isGeneral() && ! Boards::hasOwn($owner)) {
            throw ValidationException::withMessages(['board' => trans('boards.inherited')]);
        }
    }
}
