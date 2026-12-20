<?php

namespace App\Data\Uptime;

use App\Models\UptimeMonitor;

/**
 * Monitor con l'uptime calcolato sui controlli registrati da Orbital e gli ultimi controlli.
 */
readonly class UptimeMonitorData
{
    /**
     * Crea una nuova istanza.
     *
     * @param UptimeMonitor $monitor Monitor.
     * @param float|null $uptimeRecent Uptime percentuale delle ultime 24 ore (null senza controlli).
     * @param float|null $uptimeWindow Uptime percentuale degli ultimi 30 giorni (null senza controlli).
     * @param list<string> $heartbeats Stati degli ultimi controlli, dal più vecchio al più recente.
     * @param bool $missing Il monitor non compare più nell'ultima lettura (in pausa o eliminato in Uptime Kuma).
     */
    public function __construct(
        public UptimeMonitor $monitor,
        public ?float $uptimeRecent,
        public ?float $uptimeWindow,
        public array $heartbeats,
        public bool $missing,
    ) {}
}
