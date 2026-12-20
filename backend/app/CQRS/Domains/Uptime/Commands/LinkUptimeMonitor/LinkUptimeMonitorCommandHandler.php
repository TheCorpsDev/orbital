<?php

namespace App\CQRS\Domains\Uptime\Commands\LinkUptimeMonitor;

use App\Models\UptimeMonitor;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Salva il progetto del monitor. Un monitor scollegato che non compare più in Uptime Kuma viene eliminato.
 */
class LinkUptimeMonitorCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param LinkUptimeMonitorCommand $command Monitor e progetto.
     *
     * @return UptimeMonitor|null Monitor aggiornato; null se è stato eliminato.
     */
    public function handle(LinkUptimeMonitorCommand $command): ?UptimeMonitor
    {
        $monitor = UptimeMonitor::query()->findOrFail($command->monitorId);

        if ($command->projectId === null && $monitor->seen_at === null) {
            $monitor->delete();

            return null;
        }

        $monitor->update(['project_id' => $command->projectId]);

        return $monitor;
    }
}
