<?php

namespace App\CQRS\Domains\Uptime\Queries\GetUptimeKuma;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query del collegamento con Uptime Kuma (senza la chiave in chiaro).
 */
#[DoNotLog]
#[QueryHandler(GetUptimeKumaQueryHandler::class)]
readonly class GetUptimeKumaQuery implements QueryInterface {}
