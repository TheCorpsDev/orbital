<?php

namespace App\CQRS\Domains\Notifications\Commands\SavePushSubscription;

use App\CQRS\Contracts\Attributes\Sensitive;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che registra il dispositivo per le notifiche push.
 */
#[CommandHandler(SavePushSubscriptionCommandHandler::class)]
readonly class SavePushSubscriptionCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente.
     * @param string $endpoint Endpoint del servizio push del browser.
     * @param string $publicKey Chiave p256dh.
     * @param string $authToken Segreto auth.
     * @param string|null $device Nome del dispositivo.
     */
    public function __construct(
        public int $userId,
        #[Sensitive] public string $endpoint,
        #[Sensitive] public string $publicKey,
        #[Sensitive] public string $authToken,
        public ?string $device = null,
    ) {}
}
