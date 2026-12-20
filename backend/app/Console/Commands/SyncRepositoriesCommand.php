<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Console\Attributes\Signature;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use Illuminate\Console\Attributes\Description;
use App\CQRS\Domains\Sync\Commands\QueueRepositorySync\QueueRepositorySyncCommand;

/**
 * Accoda la sincronizzazione dei repository scaduti (eseguito ogni minuto dallo schedulatore).
 */
#[Signature('orbital:sync {--force : Sincronizza tutti i repository seguiti}')]
#[Description('Accoda la sincronizzazione dei repository seguiti con GitHub')]
class SyncRepositoriesCommand extends Command
{
    /**
     * Esegue il comando.
     *
     * @return int
     */
    public function handle(): int
    {
        $count = CommandBus::dispatch(new QueueRepositorySyncCommand(force: (bool) $this->option('force')));
        $this->info(trans('sync.queued', ['count' => $count]));

        return self::SUCCESS;
    }
}
