<?php

namespace App\CQRS\Domains\Search\Queries\Search;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query della ricerca ⌘K su progetti, pull request, task, esecuzioni e issue.
 */
#[DoNotLog]
#[QueryHandler(SearchQueryHandler::class)]
readonly class SearchQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $term Testo cercato.
     */
    public function __construct(
        public string $term,
    ) {}
}
