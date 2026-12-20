<?php

namespace App\CQRS\Domains\Boards\Commands\DeleteArea;

use App\Models\Area;
use App\Support\Tasks\Attachments;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Elimina l'area: colonne e task seguono per cascata, i file allegati vengono cancellati.
 */
class DeleteAreaCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param DeleteAreaCommand $command Area.
     *
     * @return void
     */
    public function handle(DeleteAreaCommand $command): void
    {
        $area = Area::with('tasks')->findOrFail($command->areaId);
        $tasks = $area->tasks;

        $area->delete();
        $tasks->each(fn ($task) => Attachments::purge($task));
    }
}
