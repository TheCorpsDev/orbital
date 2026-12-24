<?php

namespace App\Support\GitHub;

/**
 * Configurazione della GitHub App, leggibile senza chiamare GitHub.
 */
final class GitHubAppConfig
{
    /**
     * L'app è configurata (identificativo, slug e chiave privata leggibile)?
     *
     * @return bool
     */
    public static function configured(): bool
    {
        return (bool) config('github.app.id')
            && (bool) config('github.app.slug')
            && is_readable(base_path((string) config('github.app.private_key_path')));
    }
}
