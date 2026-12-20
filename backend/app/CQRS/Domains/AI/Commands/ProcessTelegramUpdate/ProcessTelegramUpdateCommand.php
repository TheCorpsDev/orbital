<?php

namespace App\CQRS\Domains\AI\Commands\ProcessTelegramUpdate;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che gestisce un messaggio o un bottone del bot Telegram (eseguito in coda).
 * Non va nel log: contiene i messaggi dell'utente.
 */
#[DoNotLog]
#[CommandHandler(ProcessTelegramUpdateCommandHandler::class)]
readonly class ProcessTelegramUpdateCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param array<string, mixed> $update Aggiornamento della Bot API.
     */
    public function __construct(
        public array $update,
    ) {}
}
