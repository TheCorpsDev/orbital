<?php

namespace App\Data\Uptime;

use App\Enums\UptimeStatus;

/**
 * Un monitor come appare in /metrics di Uptime Kuma, con le metriche dell'ultima lettura.
 */
readonly class UptimeMetricData
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $name Nome del monitor.
     * @param int|null $kumaId Identificativo in Uptime Kuma (solo dalla versione 2).
     * @param string $type Tipo (http, keyword, ping, port, push…).
     * @param string|null $url Indirizzo controllato (monitor HTTP).
     * @param string|null $hostname Host controllato (ping, porta, DNS…).
     * @param int|null $port Porta controllata.
     * @param UptimeStatus $status Stato.
     * @param int|null $responseMs Tempo di risposta in millisecondi.
     * @param int|null $certDays Giorni alla scadenza del certificato TLS.
     */
    public function __construct(
        public string $name,
        public ?int $kumaId,
        public string $type,
        public ?string $url,
        public ?string $hostname,
        public ?int $port,
        public UptimeStatus $status,
        public ?int $responseMs,
        public ?int $certDays,
    ) {}
}
