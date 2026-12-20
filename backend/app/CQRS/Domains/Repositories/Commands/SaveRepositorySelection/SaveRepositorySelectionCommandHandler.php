<?php

namespace App\CQRS\Domains\Repositories\Commands\SaveRepositorySelection;

use App\Models\Repository;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Applica tutte le scelte del primo avvio in un'unica transazione.
 */
class SaveRepositorySelectionCommandHandler implements CommandHandlerInterface
{
    /**
     * Salva la selezione.
     *
     * @param SaveRepositorySelectionCommand $command Scelte per ogni repository.
     *
     * @return int Numero di repository seguiti dopo il salvataggio.
     */
    public function handle(SaveRepositorySelectionCommand $command): int
    {
        foreach ($command->items as $item) {
            $repository = Repository::findOrFail($item['id']);
            $repository->update(['is_followed' => $item['is_followed']]);
            $repository->project?->groups()->sync($item['group_ids']);
        }

        return Repository::followed()->count();
    }
}
