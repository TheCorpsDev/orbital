<?php

namespace App\Data\Health;

use App\Enums\ServiceCheckStatus;

/**
 * DTO che rappresenta lo stato di salute dei servizi dipendenti dell'applicazione.
 */
readonly class HealthStatusData
{
    /**
     * Crea una nuova istanza.
     *
     * @param bool $isHealthy Indica se i servizi critici (DB, Redis) sono operativi e l'app può servire traffico.
     * @param ServiceCheckStatus $dbStatus Stato del database MySQL.
     * @param ServiceCheckStatus $redisStatus Stato di Redis (cache, sessioni e code).
     */
    public function __construct(
        public bool $isHealthy,
        public ServiceCheckStatus $dbStatus,
        public ServiceCheckStatus $redisStatus,
    ) {}
}
