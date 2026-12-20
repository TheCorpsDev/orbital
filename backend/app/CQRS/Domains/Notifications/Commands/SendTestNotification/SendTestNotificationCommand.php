<?php

namespace App\CQRS\Domains\Notifications\Commands\SendTestNotification;

use App\Enums\NotificationChannel;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che invia una notifica di prova su un canale.
 */
#[CommandHandler(SendTestNotificationCommandHandler::class)]
readonly class SendTestNotificationCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param NotificationChannel $channel Canale da provare.
     */
    public function __construct(
        public NotificationChannel $channel,
    ) {}
}
