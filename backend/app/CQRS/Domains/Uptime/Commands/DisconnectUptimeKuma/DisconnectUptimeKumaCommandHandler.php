<?php

namespace App\CQRS\Domains\Uptime\Commands\DisconnectUptimeKuma;

use App\Models\UptimeKumaConnection;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Toglie la chiave API; indirizzo, monitor e collegamenti ai progetti restano per un nuovo collegamento.
 */
class DisconnectUptimeKumaCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param DisconnectUptimeKumaCommand $command Comando.
     *
     * @return UptimeKumaConnection
     */
    public function handle(DisconnectUptimeKumaCommand $command): UptimeKumaConnection
    {
        $connection = UptimeKumaConnection::current();
        $connection->update(['api_key' => null, 'key_last4' => null, 'checked_at' => null, 'error' => null, 'error_at' => null]);

        return $connection;
    }
}
