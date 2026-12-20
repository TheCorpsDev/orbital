<?php

namespace App\CQRS\Domains\Groups\Queries\ListGroups;

use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query degli insiemi in ordine di posizione, con i progetti contenuti.
 */
#[QueryHandler(ListGroupsQueryHandler::class)]
readonly class ListGroupsQuery implements QueryInterface {}
