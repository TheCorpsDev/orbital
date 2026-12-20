<?php

namespace App\CQRS\Domains\AI\Commands\QueueTelegramUpdate;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che mette in coda un aggiornamento del webhook Telegram (non va nel log: contiene i messaggi).
 */
#[DoNotLog]
#[CommandHandler(QueueTelegramUpdateCommandHandler::class)]
readonly class QueueTelegramUpdateCommand implements CommandInterface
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
