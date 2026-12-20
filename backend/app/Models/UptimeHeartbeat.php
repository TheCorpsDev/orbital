<?php

namespace App\Models;

use App\Enums\UptimeStatus;
use Carbon\CarbonImmutable;
use App\Support\BusinessRules;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Prunable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Stato di un monitor a ogni lettura di Uptime Kuma: serve a calcolare l'uptime e a disegnare gli ultimi controlli.
 *
 * @property int $id
 * @property int $uptime_monitor_id
 * @property UptimeStatus $status
 * @property int|null $response_ms
 * @property CarbonImmutable $checked_at
 * @property-read UptimeMonitor $monitor
 */
#[Fillable(['uptime_monitor_id', 'status', 'response_ms', 'checked_at'])]
class UptimeHeartbeat extends Model
{
    use Prunable;

    /** Nessun created_at/updated_at: basta checked_at. */
    public $timestamps = false;

    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => UptimeStatus::class,
            'response_ms' => 'integer',
            'checked_at' => 'datetime',
        ];
    }

    /**
     * Monitor del controllo.
     *
     * @return BelongsTo<UptimeMonitor, $this>
     */
    public function monitor(): BelongsTo
    {
        return $this->belongsTo(UptimeMonitor::class, 'uptime_monitor_id');
    }

    /**
     * Controlli oltre la finestra dell'uptime, eliminati da model:prune.
     *
     * @return Builder<UptimeHeartbeat>
     */
    public function prunable(): Builder
    {
        return self::query()->where('checked_at', '<', now()->subDays(BusinessRules::UPTIME_WINDOW_DAYS));
    }
}
