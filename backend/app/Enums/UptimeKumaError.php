<?php

namespace App\Enums;

/**
 * Motivo per cui l'ultima lettura di Uptime Kuma non è riuscita.
 */
enum UptimeKumaError: string
{
    case Unreachable = 'unreachable';
    case Unauthorized = 'unauthorized';
    case InvalidResponse = 'invalid_response';
}
