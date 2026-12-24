<?php

namespace App\CQRS\Domains\Projects\Support;

use App\Models\Repository;
use App\Models\WorkflowRun;
use App\Support\Pagination;
use Illuminate\Support\Collection;
use Illuminate\Database\Query\Builder;

/**
 * Calcoli condivisi tra Panoramica e Dettaglio progetto sullo stato della CI.
 */
final class ProjectStats
{
    /**
     * Ultima esecuzione sul branch principale di ogni repository (lo stato "CI" del progetto), con due sole query.
     *
     * @param list<int> $repositoryIds Repository da esaminare.
     *
     * @return Collection<int, WorkflowRun> Esecuzioni per id del repository; manca chi non ne ha.
     */
    public static function latestDefaultBranchRuns(array $repositoryIds): Collection
    {
        $latest = WorkflowRun::query()->select('id')
            ->whereColumn('repository_id', 'repositories.id')
            ->whereColumn('head_branch', 'repositories.default_branch')
            ->orderByDesc('run_started_at')
            ->limit(1);

        $ids = Repository::query()->toBase()->whereIn('id', $repositoryIds)->selectSub($latest, 'latest_run_id')->pluck('latest_run_id')->filter();

        return WorkflowRun::query()->whereKey($ids->all())->get()->keyBy('repository_id')->toBase();
    }

    /**
     * Esiti delle ultime esecuzioni di ogni progetto, dalla più vecchia alla più recente (barre della cronologia).
     *
     * Legge solo le ultime esecuzioni di ogni repository, unite in una query: classificarle tutte con una
     * funzione finestra costringerebbe il database a riordinare l'intera tabella a ogni apertura della Panoramica.
     *
     * @param array<int, int> $projectIds Id del progetto per id del repository.
     *
     * @return array<int, list<string>> Esiti per id del progetto; manca chi non ha esecuzioni.
     */
    public static function histories(array $projectIds): array
    {
        $runs = collect();

        foreach (array_chunk(array_keys($projectIds), Pagination::RUN_HISTORY_CHUNK) as $repositoryIds) {
            $queries = array_map(fn (int $id): Builder => WorkflowRun::query()->toBase()
                ->where('repository_id', $id)
                ->orderByDesc('run_started_at')
                ->limit(Pagination::RUN_HISTORY)
                ->select('repository_id', 'status', 'conclusion', 'run_started_at'), $repositoryIds);
            $first = array_shift($queries);

            $runs = $runs->concat(array_reduce($queries, fn (Builder $all, Builder $query): Builder => $all->unionAll($query), $first)->get());
        }

        return $runs->groupBy(fn (object $run): int => $projectIds[$run->repository_id])
            ->map(fn (Collection $items): array => self::padded($items->sortByDesc('run_started_at')
                ->take(Pagination::RUN_HISTORY)
                ->reverse()
                ->map(fn (object $run): string => WorkflowRun::outcomeOf($run->status, $run->conclusion))
                ->values()
                ->all()))
            ->all();
    }

    /**
     * Riempie la cronologia a sinistra fino al numero di barre del design.
     *
     * @param list<string> $outcomes Esiti dal più vecchio al più recente.
     *
     * @return list<string>
     */
    public static function padded(array $outcomes): array
    {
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
}
