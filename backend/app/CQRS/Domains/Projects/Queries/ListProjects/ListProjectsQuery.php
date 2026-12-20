<?php

namespace App\CQRS\Domains\Projects\Queries\ListProjects;

use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Elenco dei progetti con i loro repository e ruoli (Impostazioni › Progetti).
 */
#[QueryHandler(ListProjectsQueryHandler::class)]
readonly class ListProjectsQuery implements QueryInterface
{
    /** Crea una nuova istanza. */
    public function __construct() {}
}
