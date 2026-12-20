<?php

namespace App\Data\Realtime;

/**
 * Parametri pubblici del tempo reale passati al frontend.
 */
readonly class RealtimeConfigData
{
    /**
     * Crea una nuova istanza.
     *
     * @param bool $enabled Reverb è configurato: il frontend apre il WebSocket.
     * @param string|null $key Chiave pubblica dell'app Reverb (null se disattivato).
     * @param string $path Percorso del WebSocket sullo stesso dominio dell'app (es. /ws).
     * @param string $channel Nome completo del canale privato da ascoltare (con il prefisso «private-» di Pusher).
     * @param string $event Nome dell'evento che segnala un cambiamento.
     */
    public function __construct(
        public bool $enabled,
        public ?string $key,
        public string $path,
        public string $channel,
        public string $event,
    ) {}
}
