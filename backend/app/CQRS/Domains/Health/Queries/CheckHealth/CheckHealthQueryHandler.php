<?php

namespace App\CQRS\Domains\Health\Queries\CheckHealth;

use Throwable;
use App\Enums\ServiceCheckStatus;
use Illuminate\Support\Facades\DB;
use App\Data\Health\HealthStatusData;
use Illuminate\Support\Facades\Redis;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Gestore della query CheckHealth: verifica la raggiungibilità di MySQL e Redis.
 *
 * Entrambi i servizi sono critici: senza database non ci sono dati, senza Redis
 * non funzionano sessioni, cache e code di sincronizzazione con GitHub.
 */
class CheckHealthQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue i check sui servizi dipendenti e restituisce lo stato aggregato.
     *
     * @param CheckHealthQuery $query Query senza parametri.
     *
     * @return HealthStatusData
     */
    public function handle(CheckHealthQuery $query): HealthStatusData
    {
        $dbStatus = $this->checkDb();
        $redisStatus = $this->checkRedis();

        return new HealthStatusData(
            isHealthy: $dbStatus === ServiceCheckStatus::Ok && $redisStatus === ServiceCheckStatus::Ok,
            dbStatus: $dbStatus,
            redisStatus: $redisStatus,
        );
    }

    /**
     * Verifica la connessione al database MySQL.
     *
     * @return ServiceCheckStatus
     */
    private function checkDb(): ServiceCheckStatus
    {
        try {
            DB::connection()->getPdo();

            return ServiceCheckStatus::Ok;
        } catch (Throwable) {
            return ServiceCheckStatus::Error;
        }
    }

    /**
     * Verifica la connessione a Redis.
     *
     * @return ServiceCheckStatus
     */
    private function checkRedis(): ServiceCheckStatus
    {
        try {
            Redis::ping();

            return ServiceCheckStatus::Ok;
        } catch (Throwable) {
            return ServiceCheckStatus::Error;
        }
    }
}
