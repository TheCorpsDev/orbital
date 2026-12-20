<?php

namespace App\Events;

use App\Enums\RealtimeTopic;
use App\Support\Realtime\Channels;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;

/**
 * Alcuni dati dello spazio di lavoro sono cambiati: il frontend ricarica gli argomenti indicati.
 *
 * Viene trasmesso subito (senza coda) sul canale privato dell'account; il dispositivo che ha
 * fatto la modifica viene escluso tramite l'intestazione X-Socket-ID.
 */
class WorkspaceChanged implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets;

    /**
     * Crea una nuova istanza.
     *
     * @param list<RealtimeTopic> $topics Argomenti modificati.
     */
    public function __construct(
        public array $topics,
    ) {}

    /**
     * Canale su cui trasmettere l'evento.
     *
     * @return PrivateChannel
     */
    public function broadcastOn(): PrivateChannel
    {
        return new PrivateChannel(Channels::WORKSPACE);
    }

    /**
     * Nome dell'evento ricevuto dal frontend.
     *
     * @return string
     */
    public function broadcastAs(): string
    {
        return Channels::WORKSPACE_CHANGED;
    }

    /**
     * Dati trasmessi: solo gli argomenti, mai il contenuto dei task.
     *
     * @return array{topics: list<string>}
     */
    public function broadcastWith(): array
    {
        return ['topics' => array_map(fn (RealtimeTopic $topic): string => $topic->value, $this->topics)];
    }
}
