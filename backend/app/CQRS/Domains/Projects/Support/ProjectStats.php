<?php

namespace App\CQRS\Domains\Projects\Support;

use App\Models\Repository;
use App\Models\WorkflowRun;
use App\Support\Pagination;
use Illuminate\Support\Collection;

/**
 * Calcoli condivisi tra Panoramica e Dettaglio progetto sullo stato della CI.
 */
final class ProjectStats
{
    /**
     * Ultima esecuzione sul branch principale (lo stato "CI" del progetto).
     *
     * @param Repository $repository Repository da esaminare.
     *
     * @return WorkflowRun|null
     */
    public static function latestDefaultBranchRun(Repository $repository): ?WorkflowRun
    {
        return $repository->workflowRuns()
            ->where('head_branch', $repository->default_branch)
            ->orderByDesc('run_started_at')
            ->first();
    }

    /**
     * Esiti delle ultime esecuzioni, dalla più vecchia alla più recente (barre della cronologia).
     *
     * @param Repository $repository Repository da esaminare.
     *
     * @return list<string>
     */
    public static function history(Repository $repository): array
    {
        /** @var Collection<int, WorkflowRun> $runs */
        $runs = $repository->workflowRuns()->orderByDesc('run_started_at')->limit(Pagination::RUN_HISTORY)->get();
        $outcomes = $runs->reverse()->map(fn (WorkflowRun $run) => $run->outcome())->values()->all();

        return [...array_fill(0, Pagination::RUN_HISTORY - count($outcomes), 'skip'), ...$outcomes];
    }

    /**
     * Esito sintetico della CI del progetto: ok, fail, run o none.
     *
     * @param WorkflowRun|null $run Ultima esecuzione sul branch principale.
     *
     * @return string
     */
    public static function ci(?WorkflowRun $run): string
    {
        if ($run === null) {
            return 'none';
        }

        $outcome = $run->outcome();

        return $outcome === 'skip' ? 'ok' : $outcome;
    }

    /**
     * Stato CI di un progetto: il peggiore tra i suoi repository (fallita > in corso > ok > nessuna).
     *
     * @param iterable<string> $states Stati dei singoli repository.
     *
     * @return string
     */
    public static function worst(iterable $states): string
    {
        $states = collect($states);

        foreach (['fail', 'run', 'ok'] as $state) {
            if ($states->contains($state)) {
                return $state;
            }
        }

        return 'none';
    }

    /**
     * Ultime esecuzioni di più repository insieme (per la striscia della Panoramica).
     *
     * @param list<int> $repositoryIds Repository del progetto.
     *
     * @return list<string>
     */
    public static function historyOf(array $repositoryIds): array
    {
        $runs = WorkflowRun::query()->whereIn('repository_id', $repositoryIds)->orderByDesc('run_started_at')->limit(Pagination::RUN_HISTORY)->get();
        $outcomes = $runs->reverse()->map(fn (WorkflowRun $run) => $run->outcome())->values()->all();

        return [...array_fill(0, Pagination::RUN_HISTORY - count($outcomes), 'skip'), ...$outcomes];
    }
}
