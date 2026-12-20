<?php

namespace App\Models;

use App\Enums\UptimeStatus;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Monitor di Uptime Kuma letto da /metrics, eventualmente collegato a un progetto.
 *
 * @property int $id
 * @property int|null $kuma_id
 * @property string $name
 * @property string $type
 * @property string|null $url
 * @property string|null $hostname
 * @property int|null $port
 * @property UptimeStatus $status
 * @property int|null $response_ms
 * @property int|null $cert_days
 * @property CarbonImmutable|null $status_changed_at
 * @property CarbonImmutable|null $seen_at
 * @property int|null $project_id
 * @property CarbonImmutable $created_at
 * @property CarbonImmutable $updated_at
 * @property-read Project|null $project
 */
#[Fillable(['kuma_id', 'name', 'type', 'url', 'hostname', 'port', 'status', 'response_ms', 'cert_days', 'status_changed_at', 'seen_at', 'project_id'])]
class UptimeMonitor extends Model
{
    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'kuma_id' => 'integer',
            'port' => 'integer',
            'status' => UptimeStatus::class,
            'response_ms' => 'integer',
            'cert_days' => 'integer',
            'status_changed_at' => 'datetime',
            'seen_at' => 'datetime',
            'project_id' => 'integer',
        ];
    }

    /**
     * Progetto a cui appartiene il servizio.
     *
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * Controlli registrati da Orbital, dal più recente.
     *
     * @return HasMany<UptimeHeartbeat, $this>
     */
    public function heartbeats(): HasMany
    {
        return $this->hasMany(UptimeHeartbeat::class)->latest('checked_at')->latest('id');
    }
}
