<?php

namespace App\CQRS\Domains\Boards\Commands\RenameBoard;

use App\Models\Area;
use App\Models\Project;
use App\Models\Setting;
use App\Support\Tasks\Boards;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che rinomina la board generale o quella di un progetto.
 */
class RenameBoardCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param RenameBoardCommand $command Dati del comando.
     *
     * @return void
     */
    public function handle(RenameBoardCommand $command): void
    {
        if ($command->projectId === null && $command->areaId !== null) {
            if ($command->name !== '') {
                Area::findOrFail($command->areaId)->update(['name' => $command->name]);
            }

            return;
        }

        if ($command->projectId === null) {
            Setting::write(Boards::SETTING_NAME, $command->name !== '' ? $command->name : null);

            return;
        }

        Project::findOrFail($command->projectId)->update(['board_name' => $command->name !== '' ? $command->name : null]);
    }
}
