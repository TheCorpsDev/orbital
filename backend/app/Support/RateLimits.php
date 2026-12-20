<?php

namespace App\Support;

/**
 * Limiti di frequenza delle richieste HTTP verso l'API di Orbital.
 */
final class RateLimits
{
    /** Richieste al minuto per utente (o IP se anonimo) su tutte le rotte API. */
    public const API_PER_MINUTE = 120;
}
