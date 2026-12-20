<?php

namespace App\CQRS\Domains\Notifications\Queries\ListNotifications;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query delle notifiche in app, con filtro per tipo o non lette.
 */
#[DoNotLog]
#[QueryHandler(ListNotificationsQueryHandler::class)]
readonly class ListNotificationsQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string|null $filter unread, ci, dep, task, issue o null per tutte.
     * @param int $limit Numero massimo di notifiche.
     */
    public function __construct(
        public ?string $filter = null,
        public int $limit = 100,
    ) {}
}
