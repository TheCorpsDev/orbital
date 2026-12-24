<?php

namespace App\Enums;

/**
 * Tipo di aggiornamento di una dipendenza secondo semver.
 */
enum UpdateType: string
{
    case Patch = 'patch';
    case Minor = 'minor';
    case Major = 'major';

    /**
     * Ricava il tipo confrontando due versioni (prefisso "v" ignorato).
     *
     * @param string $from Versione di partenza.
     * @param string $to Versione di arrivo.
     *
     * @return self
     */
    public static function between(string $from, string $to): self
    {
        $a = array_map('intval', explode('.', ltrim($from, 'vV')));
        $b = array_map('intval', explode('.', ltrim($to, 'vV')));

        if ($a[0] !== $b[0]) {
            return self::Major;
        }

        return ($a[1] ?? 0) !== ($b[1] ?? 0) ? self::Minor : self::Patch;
    }

    /**
     * Il tipo più grande tra quelli indicati: un gruppo con una major vale come major.
     *
     * @param array<int, self> $types Tipi degli aggiornamenti.
     *
     * @return self|null Null senza aggiornamenti.
     */
    public static function highest(array $types): ?self
    {
        foreach ([self::Major, self::Minor, self::Patch] as $type) {
            if (in_array($type, $types, true)) {
                return $type;
            }
        }

        return null;
    }
}
