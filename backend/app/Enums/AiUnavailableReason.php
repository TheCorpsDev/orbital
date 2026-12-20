<?php

namespace App\Enums;

/**
 * Perché l'AI non ha compilato la bozza (il testo dettato finisce comunque nella descrizione).
 */
enum AiUnavailableReason: string
{
    case NoKey = 'no_key';
    case Disabled = 'disabled';
    case RateLimited = 'rate_limited';
    case Error = 'error';
}
