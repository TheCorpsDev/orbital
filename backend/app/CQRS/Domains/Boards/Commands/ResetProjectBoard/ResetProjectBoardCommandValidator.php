<?php

namespace App\CQRS\Domains\Boards\Commands\ResetProjectBoard;

use App\Support\Tasks\Boards;
use App\Support\Tasks\BoardOwner;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Regole di dominio: Comando che riporta un progetto alle colonne generali, spostando i task per significato.
 */
class ResetProjectBoardCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica le regole.
     *
     * @param object $command Comando ResetProjectBoardCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var ResetProjectBoardCommand $command */
        $owner = BoardOwner::from($command->projectId, $command->areaId);
        if ($owner->isGeneral() || ! Boards::hasOwn($owner)) {
            throw ValidationException::withMessages(['board' => trans('boards.not_customized')]);
        }
    }
}
