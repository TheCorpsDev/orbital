<?php

namespace App\CQRS\Domains\Notifications\Queries\ListNotifications;

use App\Models\InboxNotification;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Elenca le notifiche più recenti con il conteggio delle non lette.
 */
class ListNotificationsQueryHandler implements QueryHandlerInterface
{
    /** Filtri che raggruppano più tipi. */
    private const array TYPES = [
        'ci' => ['ci'],
        'dep' => ['dep', 'major', 'merge'],
        'issue' => ['issue'],
        'service' => ['service'],
    ];

    /**
     * Esegue la query.
     *
     * @param ListNotificationsQuery $query Filtro.
     *
     * @return array{items: Collection<int, InboxNotification>, unread: int}
     */
    public function handle(ListNotificationsQuery $query): array
    {
        $items = InboxNotification::query()
            ->with('repository:id,name')
            ->when($query->filter === 'unread', fn (Builder $q) => $q->whereNull('read_at'))
            ->when(isset(self::TYPES[$query->filter ?? '']), fn (Builder $q) => $q->whereIn('type', self::TYPES[$query->filter]))
            ->latest('id')
            ->limit($query->limit)
            ->get();

        return ['items' => $items, 'unread' => InboxNotification::query()->whereNull('read_at')->count()];
    }
}
