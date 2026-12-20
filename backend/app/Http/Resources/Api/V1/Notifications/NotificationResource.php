<?php

namespace App\Http\Resources\Api\V1\Notifications;

use Illuminate\Http\Request;
use App\Models\InboxNotification;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Notifica in app.
 *
 * @mixin InboxNotification
 */
class NotificationResource extends JsonResource
{
    /**
     * Trasforma la notifica in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'event' => $this->event->value,
            'title' => $this->title,
            'repository' => $this->repository?->name,
            'url' => $this->url,
            'channels' => $this->channels ?? [],
            'read' => $this->read_at !== null,
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}
