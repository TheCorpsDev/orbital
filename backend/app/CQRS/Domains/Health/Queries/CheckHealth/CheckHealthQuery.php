<?php

namespace App\CQRS\Domains\Health\Queries\CheckHealth;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query per la verifica dello stato di salute dei servizi dipendenti dell'applicazione.
 */
#[DoNotLog]
#[QueryHandler(CheckHealthQueryHandler::class)]
readonly class CheckHealthQuery implements QueryInterface {}
