<?php

namespace App\Events;

use App\Models\WorkflowRun;
use Illuminate\Foundation\Events\Dispatchable;

/**
 * Un'esecuzione di workflow si è conclusa (ricevuta via webhook): base per gli avvisi.
 */
class WorkflowRunCompleted
{
    use Dispatchable;

    /**
     * Crea una nuova istanza.
     *
     * @param WorkflowRun $run Esecuzione conclusa.
     */
    public function __construct(
        public WorkflowRun $run,
    ) {}
}
