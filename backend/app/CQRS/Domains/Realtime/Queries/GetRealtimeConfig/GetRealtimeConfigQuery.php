<?php

namespace App\CQRS\Domains\Realtime\Queries\GetRealtimeConfig;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query dei parametri pubblici con cui il frontend si collega al tempo reale.
 */
#[DoNotLog]
#[QueryHandler(GetRealtimeConfigQueryHandler::class)]
readonly class GetRealtimeConfigQuery implements QueryInterface {}
