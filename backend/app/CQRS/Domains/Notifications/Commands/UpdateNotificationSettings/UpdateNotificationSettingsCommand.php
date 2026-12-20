<?php

namespace App\CQRS\Domains\Notifications\Commands\UpdateNotificationSettings;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che salva matrice degli eventi, ore di silenzio e riepilogo email.
 */
#[CommandHandler(UpdateNotificationSettingsCommandHandler::class)]
readonly class UpdateNotificationSettingsCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param array<string, mixed> $changes Chiavi da aggiornare (matrix, quiet_enabled, quiet_from, quiet_to, digest).
     */
    public function __construct(
        public array $changes,
    ) {}
}
