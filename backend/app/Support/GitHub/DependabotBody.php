<?php

namespace App\Support\GitHub;

/**
 * Estrae dal corpo di una PR di Dependabot le note di rilascio (versioni e punti
 * elenco) e il badge del punteggio di compatibilità.
 */
final class DependabotBody
{
    /** Versioni mostrate in "Novità della versione". */
    private const int MAX_VERSIONS = 5;

    /** Punti elenco mostrati per versione. */
    private const int MAX_ITEMS = 8;

    /**
     * Analizza il corpo della PR.
     *
     * @param string|null $body Corpo Markdown/HTML della PR.
     *
     * @return array{release_notes: list<array{version: string, items: list<string>}>, compatibility_badge: string|null}
     */
    public static function parse(?string $body): array
    {
        $body ??= '';

        return [
            'release_notes' => self::releaseNotes($body),
            'compatibility_badge' => preg_match('/!\[Dependabot compatibility score\]\((https:\/\/\S+?)\)/', $body, $m) === 1 ? $m[1] : null,
        ];
    }

    /**
     * Versioni con i relativi punti, da "Release notes" o in mancanza da "Changelog".
     *
     * @param string $body Corpo della PR.
     *
     * @return list<array{version: string, items: list<string>}>
     */
    private static function releaseNotes(string $body): array
    {
        $section = self::section($body, 'Release notes') ?? self::section($body, 'Changelog');

        if ($section === null) {
            return [];
        }

        $parts = preg_split('/<h[1-4][^>]*>(.*?)<\/h[1-4]>/s', $section, -1, PREG_SPLIT_DELIM_CAPTURE) ?: [];
        $versions = [];

        for ($i = 1; $i + 1 < count($parts) && count($versions) < self::MAX_VERSIONS; $i += 2) {
            if (preg_match_all('/<li>(.*?)<\/li>/s', $parts[$i + 1], $items) === false) {
                $items = [[], []];
            }
            $versions[] = [
                'version' => self::text($parts[$i]),
                'items' => array_slice(array_values(array_filter(array_map(self::text(...), $items[1]))), 0, self::MAX_ITEMS),
            ];
        }

        return $versions;
    }

    /**
     * Contenuto di un blocco <details> con il sommario indicato.
     *
     * @param string $body Corpo della PR.
     * @param string $summary Testo del sommario.
     *
     * @return string|null
     */
    private static function section(string $body, string $summary): ?string
    {
        $pattern = '/<summary>' . preg_quote($summary, '/') . '<\/summary>(.*?)<\/details>/s';

        return preg_match($pattern, $body, $m) === 1 ? $m[1] : null;
    }

    /**
     * Testo semplice da un frammento HTML.
     *
     * @param string $html Frammento.
     *
     * @return string
     */
    private static function text(string $html): string
    {
        return trim((string) preg_replace('/\s+/', ' ', html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5)));
    }
}
