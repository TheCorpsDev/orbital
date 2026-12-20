<?php

namespace App\CQRS\Domains\Notifications\Commands\DeletePushSubscription;

use App\CQRS\Contracts\Attributes\Sensitive;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che rimuove l'iscrizione push di un dispositivo.
 */
#[CommandHandler(DeletePushSubscriptionCommandHandler::class)]
readonly class DeletePushSubscriptionCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $endpoint Endpoint del dispositivo.
     */
    public function __construct(
        #[Sensitive] public string $endpoint,
    ) {}
}
