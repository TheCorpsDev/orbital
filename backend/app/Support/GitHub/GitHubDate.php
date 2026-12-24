<?php

namespace App\Support\GitHub;

use Carbon\CarbonImmutable;

/**
 * Date ISO 8601 di GitHub portate nel fuso orario dell'applicazione.
 *
 * GitHub risponde sempre in UTC, mentre Eloquent salva l'ora così com'è scritta nell'oggetto e la rilegge
 * nel fuso dell'applicazione: senza la conversione ogni data salvata risulterebbe spostata di una o due ore.
 */
final class GitHubDate
{
    /**
     * Converte una data di GitHub, null se assente.
     *
     * @param mixed $value Valore del payload.
     *
     * @return CarbonImmutable|null
     */
    public static function parse(mixed $value): ?CarbonImmutable
    {
        return is_string($value) && $value !== ''
            ? CarbonImmutable::parse($value)->setTimezone((string) config('app.timezone'))
            : null;
    }
}
