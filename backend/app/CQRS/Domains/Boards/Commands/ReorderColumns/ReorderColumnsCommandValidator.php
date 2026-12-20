<?php

namespace App\CQRS\Domains\Boards\Commands\ReorderColumns;

use App\Models\BoardColumn;
use App\Support\Tasks\Boards;
use App\Support\Tasks\BoardOwner;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Regole di dominio: Comando che salva il nuovo ordine delle colonne di una board.
 */
class ReorderColumnsCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica le regole.
     *
     * @param object $command Comando ReorderColumnsCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var ReorderColumnsCommand $command */
        $owner = BoardOwner::from($command->projectId, $command->areaId);
        if (! $owner->isGeneral() && ! Boards::hasOwn($owner)) {
            throw ValidationException::withMessages(['board' => trans('boards.inherited')]);
        }

        $existing = $owner->scope(BoardColumn::query())->pluck('id')->sort()->values()->all();
        $received = collect($command->columnIds)->sort()->values()->all();

        if ($existing !== $received) {
            throw ValidationException::withMessages(['column_ids' => trans('boards.order_mismatch')]);
        }
    }
}
