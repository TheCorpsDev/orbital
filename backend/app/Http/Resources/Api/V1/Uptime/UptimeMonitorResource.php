<?php

namespace App\Http\Resources\Api\V1\Uptime;

use Illuminate\Http\Request;
use App\Data\Uptime\UptimeMonitorData;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Monitor di Uptime Kuma: stato, indirizzo da aprire, progetto, uptime, tempo di risposta, certificato e ultimi controlli.
 *
 * @property UptimeMonitorData $resource
 */
class UptimeMonitorResource extends JsonResource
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
        $monitor = $this->resource->monitor;

        return [
            'id' => $monitor->id,
            'name' => $monitor->name,
            'type' => $monitor->type,
            'url' => $monitor->url,
            'hostname' => $monitor->hostname,
            'port' => $monitor->port,
            'status' => $monitor->status->value,
            'status_changed_at' => $monitor->status_changed_at?->toIso8601String(),
            'response_ms' => $monitor->response_ms,
            'cert_days' => $monitor->cert_days,
            'uptime_24h' => $this->resource->uptimeRecent,
            'uptime_30d' => $this->resource->uptimeWindow,
            'heartbeats' => $this->resource->heartbeats,
            'project_id' => $monitor->project_id,
            'missing' => $this->resource->missing,
        ];
    }
}
