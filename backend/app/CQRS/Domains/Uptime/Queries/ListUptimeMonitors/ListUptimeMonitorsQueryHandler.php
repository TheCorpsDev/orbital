<?php

namespace App\CQRS\Domains\Uptime\Queries\ListUptimeMonitors;

use App\Enums\UptimeStatus;
use Carbon\CarbonInterface;
use App\Models\UptimeMonitor;
use App\Support\BusinessRules;
use App\Models\UptimeHeartbeat;
use Illuminate\Support\Facades\Cache;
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

        $recent = $this->percentages($ids, now()->subHours(BusinessRules::UPTIME_RECENT_HOURS));
        $window = $this->windowPercentages($ids);

        return array_combine($ids, array_map(fn (int $id): array => ['recent' => $recent[$id] ?? null, 'window' => $window[$id] ?? null], $ids));
    }

    /**
     * Uptime dei 30 giorni, tenuto in cache qualche minuto: scorre tutto lo storico e un controllo in più
     * lo sposta di qualche millesimo, mentre la pagina lo richiede ogni minuto.
     *
     * @param list<int> $ids Monitor.
     *
     * @return array<int, float|null>
     */
    private function windowPercentages(array $ids): array
    {
        $keys = array_combine($ids, array_map(fn (int $id): string => "uptime:window:{$id}", $ids));
        $cached = Cache::many(array_values($keys));
        $percentages = array_map(fn (string $key): ?float => is_numeric($cached[$key]) ? (float) $cached[$key] : null, $keys);
        $missing = array_keys($percentages, null, true);

        if ($missing === []) {
            return $percentages;
        }

        $fresh = $this->percentages($missing, now()->subDays(BusinessRules::UPTIME_WINDOW_DAYS));

        foreach ($fresh as $id => $percentage) {
            Cache::put($keys[$id], $percentage, BusinessRules::UPTIME_WINDOW_CACHE_SECONDS);
        }

        return array_replace($percentages, $fresh);
    }

    /**
     * Percentuale di controlli riusciti da un certo momento in poi.
     *
     * @param list<int> $ids Monitor.
     * @param CarbonInterface $since Inizio del periodo.
     *
     * @return array<int, float|null> Percentuali per id del monitor; manca chi non ha controlli.
     */
    private function percentages(array $ids, CarbonInterface $since): array
    {
        return UptimeHeartbeat::query()
            ->toBase()
            ->whereIn('uptime_monitor_id', $ids)
            ->whereIn('status', [UptimeStatus::Up->value, UptimeStatus::Down->value])
            ->where('checked_at', '>=', $since)
            ->groupBy('uptime_monitor_id')
            ->select('uptime_monitor_id')
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as up', [UptimeStatus::Up->value])
            ->get()
            ->mapWithKeys(fn (object $row): array => [(int) $row->uptime_monitor_id => $this->percent((int) $row->up, (int) $row->total)])
            ->all();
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
