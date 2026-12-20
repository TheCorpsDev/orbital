<?php

namespace App\CQRS\Domains\Sync\Commands\QueueRepositorySync;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che mette in coda la sincronizzazione dei repository visibili: tutti
 * (bottone Sincronizza) o solo quelli scaduti secondo l'intervallo impostato (schedulatore).
 */
#[DoNotLog]
#[CommandHandler(QueueRepositorySyncCommandHandler::class)]
readonly class QueueRepositorySyncCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param bool $force Se true sincronizza tutto, ignorando l'intervallo.
     */
    public function __construct(
        public bool $force = false,
    ) {}
}
