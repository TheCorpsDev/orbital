<?php

namespace App\CQRS\Domains\Actions\Queries\GetJobLog;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query del log di un job diviso per step.
 */
#[DoNotLog]
#[QueryHandler(GetJobLogQueryHandler::class)]
readonly class GetJobLogQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $runId Esecuzione (identificativo locale).
     * @param int $jobId Job (identificativo GitHub).
     */
    public function __construct(
        public int $runId,
        public int $jobId,
    ) {}
}
