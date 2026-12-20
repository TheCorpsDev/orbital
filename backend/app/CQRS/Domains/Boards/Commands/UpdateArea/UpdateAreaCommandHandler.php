<?php

namespace App\CQRS\Domains\Boards\Commands\UpdateArea;

use App\Models\Area;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Salva nome e colore dell'area.
 */
class UpdateAreaCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param UpdateAreaCommand $command Modifiche.
     *
     * @return Area
     */
    public function handle(UpdateAreaCommand $command): Area
    {
        $area = Area::findOrFail($command->areaId);
        $changes = array_filter(['name' => $command->name], fn ($v) => $v !== null);

        if ($command->changeColor) {
            $changes['color'] = $command->color;
        }

        $area->update($changes);

        return $area;
    }
}
