<?php

namespace App\CQRS\Domains\Settings\Commands\UpdateSettings;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che aggiorna le impostazioni globali. I campi null non cambiano.
 */
#[CommandHandler(UpdateSettingsCommandHandler::class)]
readonly class UpdateSettingsCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int|null $syncIntervalMinutes Intervallo di sincronizzazione (5, 15 o 60).
     */
    public function __construct(
        public ?int $syncIntervalMinutes = null,
    ) {}
}
