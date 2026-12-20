<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use App\Enums\NotificationEvent;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Notifica mostrata nella pagina Notifiche.
 *
 * @property int $id
 * @property string $type
 * @property NotificationEvent $event
 * @property string $title
 * @property int|null $repository_id
 * @property string|null $url
 * @property list<string>|null $channels
 * @property CarbonImmutable|null $read_at
 * @property CarbonImmutable $created_at
 * @property-read Repository|null $repository
 */
#[Fillable(['type', 'event', 'title', 'repository_id', 'url', 'channels', 'read_at'])]
class InboxNotification extends Model
{
    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'event' => NotificationEvent::class,
            'channels' => 'array',
            'read_at' => 'datetime',
        ];
    }

    /**
     * Progetto della notifica.
     *
     * @return BelongsTo<Repository, $this>
     */
    public function repository(): BelongsTo
    {
        return $this->belongsTo(Repository::class);
    }
}
