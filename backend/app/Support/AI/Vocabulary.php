<?php

namespace App\Support\AI;

use App\Models\Project;
use App\Models\Repository;

/**
 * Parole che la trascrizione deve riconoscere così come sono: i nomi dei progetti seguiti, spesso inglesi,
 * che un riconoscimento in italiano trasformerebbe in parole simili ("worth-split" → "vorrei split").
 */
final class Vocabulary
{
    /** Caratteri massimi del suggerimento per Whisper (il limite è di circa 224 token). */
    private const int MAX_LENGTH = 600;

    /**
     * Suggerimento per Whisper: una frase con i nomi dei progetti.
     *
     * @return string
     */
    public static function whisperPrompt(): string
    {
        $names = self::projectNames();

        return $names === [] ? '' : mb_substr('Progetti: ' . implode(', ', $names) . '.', 0, self::MAX_LENGTH);
    }

    /**
     * Nomi dei progetti visibili e dei repository seguiti, scritti anche con spazi al posto di trattini e underscore ("whoami cms").
     *
     * @return list<string>
     */
    public static function projectNames(): array
    {
        return Project::visible()->pluck('name')
            ->merge(Repository::query()->followed()->pluck('name'))
            ->unique()
            ->sort(SORT_NATURAL | SORT_FLAG_CASE)
            ->flatMap(fn (string $name) => array_unique([$name, str_replace(['-', '_'], ' ', $name)]))
            ->values()
            ->all();
    }
}
