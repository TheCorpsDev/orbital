<?php

namespace App\CQRS\Domains\Roles\Queries\ListRoles;

use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Elenco dei ruoli dei repository.
 */
#[QueryHandler(ListRolesQueryHandler::class)]
readonly class ListRolesQuery implements QueryInterface
{
    /** Crea una nuova istanza. */
    public function __construct() {}
}
