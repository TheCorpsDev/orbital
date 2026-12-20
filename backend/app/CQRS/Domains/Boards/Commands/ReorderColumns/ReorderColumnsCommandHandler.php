<?php

namespace App\CQRS\Domains\Boards\Commands\ReorderColumns;

use App\Models\BoardColumn;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che salva il nuovo ordine delle colonne di una board.
 */
class ReorderColumnsCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param ReorderColumnsCommand $command Dati del comando.
     *
     * @return void
     */
    public function handle(ReorderColumnsCommand $command): void
    {
        foreach ($command->columnIds as $position => $id) {
            BoardColumn::query()->whereKey($id)->update(['position' => $position]);
        }
    }
}
