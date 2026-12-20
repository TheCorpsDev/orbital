<?php

/*
|--------------------------------------------------------------------------
| Orbital
|--------------------------------------------------------------------------
|
| Canali di notifica: bot Telegram, chiavi VAPID per le notifiche push e
| destinatario delle email (inviate con Resend in produzione); modelli Groq
| dell'assistente vocale.
|
*/

return [

    'telegram' => [
        // Token del bot creato con @BotFather.
        'bot_token' => env('TELEGRAM_BOT_TOKEN'),
        'api_url' => 'https://api.telegram.org',
        // Segreto del webhook (header X-Telegram-Bot-Api-Secret-Token): php artisan orbital:telegram-webhook.
        'webhook_secret' => env('TELEGRAM_WEBHOOK_SECRET'),
    ],

    'groq' => [
        // Le chiavi sono dei singoli utenti (Impostazioni › Intelligenza artificiale), qui solo i modelli.
        'api_url' => env('GROQ_API_URL', 'https://api.groq.com/openai/v1'),
        'chat_model' => env('GROQ_CHAT_MODEL', 'openai/gpt-oss-120b'),
        'transcription_model' => env('GROQ_TRANSCRIPTION_MODEL', 'whisper-large-v3-turbo'),
        'timeout' => 30,
    ],

    'uptime_kuma' => [
        // Indirizzo e chiave API si impostano da Impostazioni › Uptime Kuma; qui solo il timeout di /metrics.
        'timeout' => 10,
    ],

    'push' => [
        // Chiavi VAPID: php artisan orbital:vapid genera una coppia da copiare nel .env.
        'public_key' => env('VAPID_PUBLIC_KEY'),
        'private_key' => env('VAPID_PRIVATE_KEY'),
        'subject' => env('VAPID_SUBJECT', 'mailto:orbital@example.com'),
    ],

    'mail' => [
        // Destinatario di avvisi e riepiloghi; se vuoto si usa l'email dell'utente.
        'to' => env('ORBITAL_NOTIFY_EMAIL'),
    ],
];
