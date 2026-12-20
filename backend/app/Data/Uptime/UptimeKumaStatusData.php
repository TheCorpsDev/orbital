<?php

namespace App\Data\Uptime;

use App\Models\UptimeKumaConnection;

/**
 * Collegamento con Uptime Kuma e quanti monitor ci sono.
 */
readonly class UptimeKumaStatusData
{
    /**
     * Crea una nuova istanza.
     *
     * @param UptimeKumaConnection $connection Collegamento.
     * @param int $monitorsCount Monitor letti.
     * @param int $linkedCount Monitor collegati a un progetto.
     */
    public function __construct(
        public UptimeKumaConnection $connection,
        public int $monitorsCount,
        public int $linkedCount,
    ) {}
}
