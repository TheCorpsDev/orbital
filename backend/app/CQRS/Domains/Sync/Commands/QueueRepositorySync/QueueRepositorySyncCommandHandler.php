<?php

namespace App\CQRS\Domains\Sync\Commands\QueueRepositorySync;

use App\Models\Setting;
use App\Models\Repository;
use App\Support\BusinessRules;
use App\Jobs\SyncRepositoryJob;
use Illuminate\Support\Facades\Cache;
use App\Support\GitHub\GitHubAppConfig;
use Illuminate\Database\Eloquent\Builder;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Accoda un SyncRepositoryJob per ogni repository da aggiornare.
 *
 * Lo schedulatore passa ogni minuto: un repository la cui sincronizzazione fallisce resta scaduto, quindi
 * si ricorda anche l'ultimo tentativo e lo si riprova dopo un intervallo intero, non a ogni passaggio.
 */
class QueueRepositorySyncCommandHandler implements CommandHandlerInterface
{
    /**
     * Accoda le sincronizzazioni.
     *
     * @param QueueRepositorySyncCommand $command Modalità.
     *
     * @return int Numero di repository accodati.
     */
    public function handle(QueueRepositorySyncCommand $command): int
    {
        // Senza GitHub App configurata ogni job fallirebbe: lo schedulatore non accoda niente.
        if (! $command->force && ! GitHubAppConfig::configured()) {
            return 0;
        }

        $minutes = (int) Setting::read(BusinessRules::SETTING_SYNC_INTERVAL, BusinessRules::DEFAULT_SYNC_INTERVAL_MINUTES);

        $ids = Repository::visible()
            ->when(! $command->force, fn (Builder $q) => $q->where(fn (Builder $w) => $w
                ->whereNull('activity_synced_at')
                ->orWhere('activity_synced_at', '<=', now()->subMinutes($minutes))))
            ->pluck('id')
            ->filter(fn (int $id) => $command->force || Cache::add("github:sync-attempt:{$minutes}:{$id}", true, now()->addMinutes($minutes)));

        foreach ($ids as $id) {
            SyncRepositoryJob::dispatch((int) $id);
        }

        return $ids->count();
    }
}
