<?php

namespace App\Events;

use App\Models\Issue;
use Illuminate\Foundation\Events\Dispatchable;

/**
 * Una issue è stata aperta da qualcun altro (ricevuta via webhook).
 */
class IssueOpened
{
    use Dispatchable;

    /**
     * Crea una nuova istanza.
     *
     * @param Issue $issue Issue aperta.
     */
    public function __construct(
        public Issue $issue,
    ) {}
}
