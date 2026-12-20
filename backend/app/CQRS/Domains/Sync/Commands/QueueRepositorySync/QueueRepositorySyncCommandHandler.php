<?php

namespace App\CQRS\Domains\Sync\Commands\QueueRepositorySync;

use App\Models\Setting;
use App\Models\Repository;
use App\Support\BusinessRules;
use App\Jobs\SyncRepositoryJob;
use Illuminate\Database\Eloquent\Builder;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Accoda un SyncRepositoryJob per ogni repository da aggiornare.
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
        $minutes = (int) Setting::read(BusinessRules::SETTING_SYNC_INTERVAL, BusinessRules::DEFAULT_SYNC_INTERVAL_MINUTES);

        $ids = Repository::visible()
            ->when(! $command->force, fn (Builder $q) => $q->where(fn (Builder $w) => $w
                ->whereNull('activity_synced_at')
                ->orWhere('activity_synced_at', '<=', now()->subMinutes($minutes))))
            ->pluck('id');

        foreach ($ids as $id) {
            SyncRepositoryJob::dispatch((int) $id);
        }

        return $ids->count();
    }
}
