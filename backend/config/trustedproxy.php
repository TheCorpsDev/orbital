<?php

/**
 * Proxy fidati. Laravel legge questo file come ripiego quando il middleware non ha un elenco proprio
 * (vedi `TrustProxies::setTrustedProxyIpAddresses`): sta in config e non in `bootstrap/app.php`
 * perché `env()` fuori dai file di config non funziona con `config:cache`.
 */
return [

    /*
    |--------------------------------------------------------------------------
    | Proxy fidati
    |--------------------------------------------------------------------------
    |
    | Dietro Nginx Proxy Manager l'IP del client arriva in X-Forwarded-For: senza proxy fidati i limiti
    | per IP (login, 2FA) condividerebbero un solo contatore. Elenco separato da virgole (IP o CIDR);
    | vuoto = nessun proxy fidato.
    |
    */

    'proxies' => array_values(array_filter(array_map('trim', explode(',', (string) env('TRUSTED_PROXIES', ''))))) ?: null,

];
