<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Broadcaster predefinito
    |--------------------------------------------------------------------------
    |
    | "reverb" invia gli eventi in tempo reale al server WebSocket (servizio
    | `reverb` di Docker Compose); "log" e "null" li scrivono nel log o li
    | scartano, e il frontend resta sull'aggiornamento classico.
    |
    */

    'default' => env('BROADCAST_CONNECTION', 'null'),

    'connections' => [

        'reverb' => [
            'driver' => 'reverb',
            'key' => env('REVERB_APP_KEY'),
            'secret' => env('REVERB_APP_SECRET'),
            'app_id' => env('REVERB_APP_ID'),
            'options' => [
                // Indirizzo interno di Reverb visto dal backend (rete Docker), non quello pubblico.
                'host' => env('REVERB_HOST', 'reverb'),
                'port' => env('REVERB_PORT', 8080),
                'scheme' => env('REVERB_SCHEME', 'http'),
                // Stesso prefisso del server (/ws); la barra finale serve al client Pusher per non scartarlo.
                'path' => rtrim((string) env('REVERB_SERVER_PATH', ''), '/') . '/',
                'useTLS' => env('REVERB_SCHEME', 'http') === 'https',
            ],
            'client_options' => [
                // Se Reverb non risponde l'operazione non deve restare appesa: l'evento si perde e basta.
                'connect_timeout' => 1,
                'timeout' => 2,
            ],
        ],

        'log' => [
            'driver' => 'log',
        ],

        'null' => [
            'driver' => 'null',
        ],

    ],

];
