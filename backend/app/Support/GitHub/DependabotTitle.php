<?php

namespace App\Support\GitHub;

use App\Enums\UpdateType;

/**
 * Estrae pacchetto, versioni ed ecosistema dalle pull request di Dependabot.
 *
 * Gestisce "Bump x from 1.0 to 1.1", i prefissi convenzionali ("build(deps): bump …",
 * "chore(deps-dev): bump …") e gli aggiornamenti di gruppo ("Bump the npm group …").
 */
final class DependabotTitle
{
    /** Login di Dependabot su GitHub. */
    public const string BOT_LOGIN = 'dependabot[bot]';

    /** Ecosistemi del branch Dependabot → nome breve mostrato nel design. */
    private const array ECOSYSTEMS = [
        'npm_and_yarn' => 'npm',
        'composer' => 'composer',
        'github_actions' => 'actions',
        'docker' => 'docker',
        'pip' => 'pip',
        'bundler' => 'bundler',
        'go_modules' => 'go',
        'cargo' => 'cargo',
        'gradle' => 'gradle',
        'maven' => 'maven',
        'nuget' => 'nuget',
    ];

    /**
     * Analizza titolo e branch di una PR di Dependabot.
     *
     * @param string $title Titolo della PR.
     * @param string $headRef Branch della PR (dependabot/<ecosistema>/…).
     * @param string|null $body Corpo della PR, usato quando il titolo non riporta le versioni.
     *
     * @return array{dependency_name: string|null, dependency_from: string|null, dependency_to: string|null, update_type: UpdateType|null, ecosystem: string|null}
     */
    public static function parse(string $title, string $headRef, ?string $body = null): array
    {
        $result = [
            'dependency_name' => null,
            'dependency_from' => null,
            'dependency_to' => null,
            'update_type' => null,
            'ecosystem' => self::ecosystem($headRef),
        ];

        if (preg_match('/bump (\S+) from (\S+) to (\S+)/i', $title, $m) === 1) {
            $result['dependency_name'] = $m[1];
            $result['dependency_from'] = $m[2];
            $result['dependency_to'] = $m[3];
            $result['update_type'] = UpdateType::between($m[2], $m[3]);
        } elseif (preg_match('/bump the (.+?) group/i', $title, $m) === 1) {
            $result['dependency_name'] = $m[1];
            $result['update_type'] = UpdateType::highest(array_column(self::updates($body), 'type')) ?? UpdateType::Minor;
        } elseif (preg_match('/bump (\S+) and (\S+)/i', $title) === 1 && ($updates = self::updates($body)) !== []) {
            // Più pacchetti aggiornati insieme: il titolo non ha le versioni, il corpo sì.
            $result['dependency_name'] = $updates[0]['name'];
            $result['dependency_from'] = $updates[0]['from'];
            $result['dependency_to'] = $updates[0]['to'];
            $result['update_type'] = UpdateType::highest(array_column($updates, 'type'));
        }

        return $result;
    }

    /**
     * Aggiornamenti elencati nel corpo della PR ("Updates `x` from 1.0 to 1.1").
     *
     * @param string|null $body Corpo della PR.
     *
     * @return list<array{name: string, from: string, to: string, type: UpdateType}>
     */
    private static function updates(?string $body): array
    {
        preg_match_all('/Updates `([^`]+)` from (\S+) to (\S+)/', $body ?? '', $matches, PREG_SET_ORDER);

        return array_map(fn (array $m) => [
            'name' => $m[1],
            'from' => $m[2],
            'to' => $m[3],
            'type' => UpdateType::between($m[2], $m[3]),
        ], $matches);
    }

    /**
     * Ecosistema ricavato dal branch.
     *
     * @param string $headRef Branch della PR.
     *
     * @return string|null
     */
    public static function ecosystem(string $headRef): ?string
    {
        $parts = explode('/', $headRef);

        if ($parts[0] !== 'dependabot' || ! isset($parts[1])) {
            return null;
        }

        return self::ECOSYSTEMS[$parts[1]] ?? $parts[1];
    }
}
