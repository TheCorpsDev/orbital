<?php

/*
|--------------------------------------------------------------------------
| GitHub
|--------------------------------------------------------------------------
|
| Configurazione della GitHub App con cui Orbital legge PR, issue e Actions
| dei repository in cui è installata, e dell'allowlist degli account che
| possono accedere all'app.
|
*/

return [

    // Base dell'API REST di GitHub.
    'api_url' => env('GITHUB_API_URL', 'https://api.github.com'),

    // Versione dell'API REST richiesta in ogni chiamata.
    'api_version' => '2022-11-28',

    'app' => [
        'id' => env('GITHUB_APP_ID'),
        'slug' => env('GITHUB_APP_SLUG'),
        // Percorso relativo alla root del backend del file .pem scaricato da GitHub.
        'private_key_path' => env('GITHUB_APP_PRIVATE_KEY_PATH', 'storage/app/private/github-app.pem'),
        'webhook_secret' => env('GITHUB_WEBHOOK_SECRET'),
    ],

    // Login GitHub autorizzati ad accedere e ad installare la GitHub App (utenti o organizzazioni).
    'allowed_logins' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('ORBITAL_ALLOWED_GITHUB_LOGINS', '')),
    ))),

];
