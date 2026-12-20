<?php

namespace App\CQRS\Domains\Uptime\Queries\ListUptimeMonitors;

use App\Enums\UptimeStatus;
use App\Models\UptimeMonitor;
use App\Support\BusinessRules;
use App\Models\UptimeHeartbeat;
use App\Data\Uptime\UptimeMonitorData;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Monitor ordinati per gravità (giù, in attesa, manutenzione, online; quelli spariti in fondo) e per nome,
 * con l'uptime delle ultime 24 ore e dei 30 giorni calcolato sui controlli di Orbital.
 */
class ListUptimeMonitorsQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param ListUptimeMonitorsQuery $query Filtri.
     *
     * @return list<UptimeMonitorData>
     */
    public function handle(ListUptimeMonitorsQuery $query): array
    {
        $monitors = UptimeMonitor::query()
            ->when($query->projectId !== null, fn ($q) => $q->where('project_id', $query->projectId))
            ->when($query->monitorId !== null, fn ($q) => $q->whereKey($query->monitorId))
            ->get()
            ->sortBy([
                fn (UptimeMonitor $a, UptimeMonitor $b): int => ($a->seen_at === null) <=> ($b->seen_at === null),
                fn (UptimeMonitor $a, UptimeMonitor $b): int => $a->status->order() <=> $b->status->order(),
                fn (UptimeMonitor $a, UptimeMonitor $b): int => strnatcasecmp($a->name, $b->name),
            ])
            ->values();

        $stats = $this->uptime($monitors->pluck('id')->all());

        return $monitors->map(fn (UptimeMonitor $monitor): UptimeMonitorData => new UptimeMonitorData(
            monitor: $monitor,
            uptimeRecent: $stats[$monitor->id]['recent'] ?? null,
            uptimeWindow: $stats[$monitor->id]['window'] ?? null,
            heartbeats: $this->heartbeats($monitor),
            missing: $monitor->seen_at === null,
        ))->all();
    }

    /**
     * Uptime percentuale per monitor: controlli «su» sul totale di quelli su o giù.
     *
     * @param list<int> $ids Monitor.
     *
     * @return array<int, array{recent: float|null, window: float|null}>
     */
    private function uptime(array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        $up = UptimeStatus::Up->value;
        $recentSince = now()->subHours(BusinessRules::UPTIME_RECENT_HOURS)->toDateTimeString();

        $rows = UptimeHeartbeat::query()
            ->toBase()
            ->whereIn('uptime_monitor_id', $ids)
            ->whereIn('status', [UptimeStatus::Up->value, UptimeStatus::Down->value])
            ->where('checked_at', '>=', now()->subDays(BusinessRules::UPTIME_WINDOW_DAYS))
            ->groupBy('uptime_monitor_id')
            ->selectRaw('uptime_monitor_id')
            ->selectRaw('COUNT(*) as total_window')
            ->selectRaw('SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as up_window', [$up])
            ->selectRaw('SUM(CASE WHEN checked_at >= ? THEN 1 ELSE 0 END) as total_recent', [$recentSince])
            ->selectRaw('SUM(CASE WHEN checked_at >= ? AND status = ? THEN 1 ELSE 0 END) as up_recent', [$recentSince, $up])
            ->get();

        $stats = [];

        foreach ($rows as $row) {
            $stats[(int) $row->uptime_monitor_id] = [
                'recent' => $this->percent((int) $row->up_recent, (int) $row->total_recent),
                'window' => $this->percent((int) $row->up_window, (int) $row->total_window),
            ];
        }

        return $stats;
    }

    /**
     * Percentuale arrotondata; null senza controlli.
     *
     * @param int $up Controlli riusciti.
     * @param int $total Controlli considerati.
     *
     * @return float|null
     */
    private function percent(int $up, int $total): ?float
    {
        return $total > 0 ? round($up / $total * 100, BusinessRules::UPTIME_PERCENT_DECIMALS) : null;
    }

    /**
     * Stati degli ultimi controlli, dal più vecchio al più recente.
     *
     * @param UptimeMonitor $monitor Monitor.
     *
     * @return list<string>
     */
    private function heartbeats(UptimeMonitor $monitor): array
    {
        return $monitor->heartbeats()
            ->limit(BusinessRules::UPTIME_HEARTBEATS_SHOWN)
            ->get(['status'])
            ->reverse()
            ->map(fn (UptimeHeartbeat $heartbeat): string => $heartbeat->status->value)
            ->values()
            ->all();
    }
}
