<?php

namespace App\CQRS\Domains\Settings\Queries\GetSettings;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query delle impostazioni globali dell'istanza.
 */
#[DoNotLog]
#[QueryHandler(GetSettingsQueryHandler::class)]
readonly class GetSettingsQuery implements QueryInterface {}
