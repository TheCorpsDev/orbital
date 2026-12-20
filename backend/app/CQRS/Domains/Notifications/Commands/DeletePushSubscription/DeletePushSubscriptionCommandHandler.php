<?php

namespace App\CQRS\Domains\Notifications\Commands\DeletePushSubscription;

use App\Models\PushSubscription;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che rimuove l'iscrizione push di un dispositivo.
 */
class DeletePushSubscriptionCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param DeletePushSubscriptionCommand $command Dati del comando.
     *
     * @return void
     */
    public function handle(DeletePushSubscriptionCommand $command): void
    {
        PushSubscription::query()->where('endpoint_hash', hash('sha256', $command->endpoint))->delete();
    }
}
