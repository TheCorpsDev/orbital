<?php

namespace App\CQRS\Domains\Boards\Commands\CreateColumn;

use App\Models\BoardColumn;
use App\Support\Tasks\BoardOwner;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che aggiunge una colonna in fondo alla board generale o di un progetto personalizzato.
 */
class CreateColumnCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param CreateColumnCommand $command Dati del comando.
     *
     * @return BoardColumn
     */
    public function handle(CreateColumnCommand $command): BoardColumn
    {
        return BoardColumn::create([
            'project_id' => $command->projectId,
            'area_id' => $command->projectId === null ? $command->areaId : null,
            'name' => $command->name,
            'category' => $command->category,
            'color' => $command->color,
            'position' => (int) BoardOwner::from($command->projectId, $command->areaId)->scope(BoardColumn::query())->max('position') + 1,
        ]);
    }
}
