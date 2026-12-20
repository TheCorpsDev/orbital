<?php

namespace App\CQRS\Domains\Realtime\Queries\GetRealtimeConfig;

use App\Support\Realtime\Channels;
use App\Data\Realtime\RealtimeConfigData;
use Illuminate\Broadcasting\PrivateChannel;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Legge dalla configurazione se Reverb è attivo e con quale chiave pubblica collegarsi.
 *
 * Il segreto non esce mai: al browser bastano la chiave dell'app e il percorso WebSocket.
 */
class GetRealtimeConfigQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param GetRealtimeConfigQuery $query Query senza parametri.
     *
     * @return RealtimeConfigData
     */
    public function handle(GetRealtimeConfigQuery $query): RealtimeConfigData
    {
        $key = (string) config('broadcasting.connections.reverb.key');
        $enabled = config('broadcasting.default') === Channels::DRIVER && $key !== '';

        return new RealtimeConfigData(
            enabled: $enabled,
            key: $enabled ? $key : null,
            path: (string) config('reverb.servers.reverb.path'),
            channel: new PrivateChannel(Channels::WORKSPACE)->name,
            event: Channels::WORKSPACE_CHANGED,
        );
    }
}
