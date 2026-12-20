<?php

namespace App\Events;

use App\Models\PullRequest;
use Illuminate\Foundation\Events\Dispatchable;

/**
 * Una pull request è stata aperta o aggiornata (ricevuta via webhook): base per gli avvisi.
 */
class PullRequestSynced
{
    use Dispatchable;

    /**
     * Crea una nuova istanza.
     *
     * @param PullRequest $pullRequest Pull request aggiornata.
     */
    public function __construct(
        public PullRequest $pullRequest,
    ) {}
}
