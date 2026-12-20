<?php

namespace App\Jobs;

use App\Support\BusinessRules;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use App\CQRS\Domains\Sync\Commands\SyncRepositoryActivity\SyncRepositoryActivityCommand;

/**
 * Sincronizza un repository in coda. Unico per repository: raffiche di webhook
 * (es. molti check_run) producono una sola sincronizzazione.
 */
class SyncRepositoryJob implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    /** Tentativi in caso di errore temporaneo di GitHub. */
    public int $tries = 3;

    /** Secondi tra un tentativo e l'altro. */
    public int $backoff = 30;

    /**
     * Crea una nuova istanza.
     *
     * @param int $repositoryId Repository da sincronizzare.
     */
    public function __construct(
        public int $repositoryId,
    ) {}

    /**
     * Chiave di unicità del job.
     *
     * @return string
     */
    public function uniqueId(): string
    {
        return (string) $this->repositoryId;
    }

    /**
     * Secondi per cui il job resta unico.
     *
     * @return int
     */
    public function uniqueFor(): int
    {
        return BusinessRules::SYNC_JOB_UNIQUE_SECONDS;
    }

    /**
     * Esegue la sincronizzazione.
     *
     * @return void
     */
    public function handle(): void
    {
        CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $this->repositoryId));
    }
}
