<?php

namespace App\CQRS\Domains\Uptime\Queries\ListUptimeMonitors;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query dei monitor di Uptime Kuma con uptime e ultimi controlli. Il frontend la ricarica a ogni lettura (#[DoNotLog]).
 */
#[DoNotLog]
#[QueryHandler(ListUptimeMonitorsQueryHandler::class)]
readonly class ListUptimeMonitorsQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int|null $projectId Solo i monitor di questo progetto.
     * @param int|null $monitorId Solo questo monitor.
     */
    public function __construct(
        public ?int $projectId = null,
        public ?int $monitorId = null,
    ) {}
}
