<?php

namespace App\CQRS\Domains\AI\Commands\QueueTelegramUpdate;

use App\Jobs\ProcessTelegramUpdateJob;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Accoda il job che gestisce l'aggiornamento: il webhook risponde subito a Telegram.
 */
class QueueTelegramUpdateCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param QueueTelegramUpdateCommand $command Aggiornamento.
     *
     * @return void
     */
    public function handle(QueueTelegramUpdateCommand $command): void
    {
        ProcessTelegramUpdateJob::dispatch($command->update);
    }
}
