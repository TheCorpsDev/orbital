<?php

namespace App\Http\Resources\Api\V1\Uptime;

use Illuminate\Http\Request;
use App\Support\BusinessRules;
use App\Data\Uptime\UptimeKumaStatusData;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Collegamento con Uptime Kuma senza la chiave: solo se c'è, le ultime 4 cifre, l'ultima lettura e l'eventuale errore.
 *
 * @property UptimeKumaStatusData $resource
 */
class UptimeKumaResource extends JsonResource
{
    /**
     * Trasforma la risorsa in array.
     *
     * @param Request $request Richiesta HTTP corrente.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $connection = $this->resource->connection;

        return [
            'configured' => $connection->isConfigured(),
            'url' => $connection->url,
            'key_last4' => $connection->key_last4,
            'interval_minutes' => $connection->interval_minutes,
            'intervals' => BusinessRules::UPTIME_INTERVALS,
            'checked_at' => $connection->checked_at?->toIso8601String(),
            'error' => $connection->error ? [
                'code' => $connection->error->value,
                'message' => trans('uptime.errors.' . $connection->error->value),
                'since' => $connection->error_at?->toIso8601String(),
            ] : null,
            'monitors_count' => $this->resource->monitorsCount,
            'linked_count' => $this->resource->linkedCount,
        ];
    }
}
