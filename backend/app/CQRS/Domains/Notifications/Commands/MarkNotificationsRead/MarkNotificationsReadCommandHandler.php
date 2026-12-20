<?php

namespace App\CQRS\Domains\Notifications\Commands\MarkNotificationsRead;

use App\Models\InboxNotification;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che segna come lette alcune notifiche o tutte.
 */
class MarkNotificationsReadCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param MarkNotificationsReadCommand $command Dati del comando.
     *
     * @return int Notifiche aggiornate.
     */
    public function handle(MarkNotificationsReadCommand $command): int
    {
        return InboxNotification::query()
            ->whereNull('read_at')
            ->when($command->ids !== null, fn ($q) => $q->whereKey($command->ids))
            ->update(['read_at' => now()]);
    }
}
