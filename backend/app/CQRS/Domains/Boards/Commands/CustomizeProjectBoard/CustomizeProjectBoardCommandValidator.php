<?php

namespace App\CQRS\Domains\Boards\Commands\CustomizeProjectBoard;

use App\Support\Tasks\Boards;
use App\Support\Tasks\BoardOwner;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Regole di dominio: Comando che dà a un progetto colonne proprie, copiando quelle generali.
 */
class CustomizeProjectBoardCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica le regole.
     *
     * @param object $command Comando CustomizeProjectBoardCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var CustomizeProjectBoardCommand $command */
        $owner = BoardOwner::from($command->projectId, $command->areaId);
        if ($owner->isGeneral() || Boards::hasOwn($owner)) {
            throw ValidationException::withMessages(['board' => trans('boards.already_customized')]);
        }
    }
}
