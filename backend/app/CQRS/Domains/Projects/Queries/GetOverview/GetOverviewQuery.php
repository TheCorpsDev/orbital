<?php

namespace App\CQRS\Domains\Projects\Queries\GetOverview;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query della Panoramica: riquadri "Da fare adesso" e schede dei progetti seguiti.
 */
#[DoNotLog]
#[QueryHandler(GetOverviewQueryHandler::class)]
readonly class GetOverviewQuery implements QueryInterface {}
