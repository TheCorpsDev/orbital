<?php

namespace App\Support\AI;

/**
 * Lingue della dettatura (codici ISO 639-1 accettati da Whisper).
 */
final class Languages
{
    /** Lingue disponibili in Impostazioni. */
    public const array SUPPORTED = ['it', 'en'];

    /** Lingua predefinita, quella del design. */
    public const string DEFAULT = 'it';
}
