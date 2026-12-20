<?php

namespace App\CQRS\Domains\GitHub\Queries\GetGitHubAppStatus;

use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query dello stato della GitHub App (Primo avvio e Impostazioni › Repository).
 */
#[QueryHandler(GetGitHubAppStatusQueryHandler::class)]
readonly class GetGitHubAppStatusQuery implements QueryInterface {}
