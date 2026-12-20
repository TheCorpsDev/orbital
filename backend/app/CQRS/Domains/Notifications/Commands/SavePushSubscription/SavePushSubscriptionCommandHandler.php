<?php

namespace App\CQRS\Domains\Notifications\Commands\SavePushSubscription;

use App\Models\PushSubscription;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che registra il dispositivo per le notifiche push.
 */
class SavePushSubscriptionCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param SavePushSubscriptionCommand $command Dati del comando.
     *
     * @return PushSubscription
     */
    public function handle(SavePushSubscriptionCommand $command): PushSubscription
    {
        return PushSubscription::updateOrCreate(['endpoint_hash' => hash('sha256', $command->endpoint)], [
            'user_id' => $command->userId,
            'endpoint' => $command->endpoint,
            'public_key' => $command->publicKey,
            'auth_token' => $command->authToken,
            'device' => $command->device,
        ]);
    }
}
