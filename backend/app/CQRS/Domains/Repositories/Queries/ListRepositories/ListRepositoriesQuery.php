<?php

namespace App\CQRS\Domains\Repositories\Queries\ListRepositories;

use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query dei repository accessibili, con filtri per testo, stato "seguito" e insieme.
 */
#[QueryHandler(ListRepositoriesQueryHandler::class)]
readonly class ListRepositoriesQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string|null $search Testo cercato nel nome completo.
     * @param bool|null $followed Se valorizzato, solo seguiti (true) o non seguiti (false).
     * @param int|null $groupId Se valorizzato, solo i repository dell'insieme.
     */
    public function __construct(
        public ?string $search = null,
        public ?bool $followed = null,
        public ?int $groupId = null,
    ) {}
}
