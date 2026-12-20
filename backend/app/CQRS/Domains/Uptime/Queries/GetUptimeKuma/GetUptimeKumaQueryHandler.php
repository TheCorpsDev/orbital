<?php

namespace App\CQRS\Domains\Uptime\Queries\GetUptimeKuma;

use App\Models\UptimeMonitor;
use App\Models\UptimeKumaConnection;
use App\Data\Uptime\UptimeKumaStatusData;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Restituisce il collegamento con il numero di monitor e di quelli collegati a un progetto.
 */
class GetUptimeKumaQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param GetUptimeKumaQuery $query Query.
     *
     * @return UptimeKumaStatusData
     */
    public function handle(GetUptimeKumaQuery $query): UptimeKumaStatusData
    {
        return new UptimeKumaStatusData(
            connection: UptimeKumaConnection::current(),
            monitorsCount: UptimeMonitor::query()->count(),
            linkedCount: UptimeMonitor::query()->whereNotNull('project_id')->count(),
        );
    }
}
