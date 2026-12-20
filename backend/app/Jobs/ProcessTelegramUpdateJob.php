<?php

namespace App\Jobs;

use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\CQRS\Domains\AI\Commands\ProcessTelegramUpdate\ProcessTelegramUpdateCommand;

/**
 * Gestisce in coda un aggiornamento del bot Telegram: il webhook risponde subito, la trascrizione avviene qui.
 */
class ProcessTelegramUpdateJob implements ShouldQueue
{
    use Queueable;

    /** Un solo tentativo: ripetere un vocale già gestito creerebbe bozze doppie. */
    public int $tries = 1;

    /**
     * Crea una nuova istanza.
     *
     * @param array<string, mixed> $update Aggiornamento della Bot API.
     */
    public function __construct(
        public array $update,
    ) {}

    /**
     * Esegue il job.
     *
     * @return void
     */
    public function handle(): void
    {
        CommandBus::dispatch(new ProcessTelegramUpdateCommand(update: $this->update));
    }
}
