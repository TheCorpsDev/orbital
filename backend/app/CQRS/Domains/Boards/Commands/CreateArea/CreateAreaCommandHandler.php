<?php

namespace App\CQRS\Domains\Boards\Commands\CreateArea;

use App\Models\Area;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Crea l'area in fondo all'elenco; usa le colonne della board generale.
 */
class CreateAreaCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param CreateAreaCommand $command Nome e colore.
     *
     * @return Area
     */
    public function handle(CreateAreaCommand $command): Area
    {
        return Area::create([
            'name' => $command->name,
            'color' => $command->color,
            'position' => (int) Area::query()->max('position') + 1,
        ]);
    }
}
