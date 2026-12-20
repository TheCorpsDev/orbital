<?php

namespace App\Data\GitHub;

use App\Models\GitHubInstallation;
use Illuminate\Database\Eloquent\Collection;

/**
 * Stato della GitHub App: se è configurata, dove installarla e le installazioni collegate.
 */
readonly class GitHubAppStatusData
{
    /**
     * Crea una nuova istanza.
     *
     * @param bool $configured Indica se ID, slug e chiave privata sono presenti.
     * @param string|null $installUrl Pagina GitHub da cui installare l'app.
     * @param Collection<int, GitHubInstallation> $installations Installazioni collegate con il conteggio dei repository.
     */
    public function __construct(
        public bool $configured,
        public ?string $installUrl,
        public Collection $installations,
    ) {}
}
