<?php

namespace App\CQRS\Domains\Actions\Queries\GetWorkflowHealth;

use App\Models\Repository;
use App\Models\WorkflowRun;
use App\Support\BusinessRules;
use Illuminate\Database\Eloquent\Builder;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Calcola per ogni coppia progetto/workflow l'ultimo esito e la percentuale di successo.
 */
class GetWorkflowHealthQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query: prima i workflow falliti, poi i meno affidabili.
     *
     * @param GetWorkflowHealthQuery $query Filtro per insieme.
     *
     * @return list<array<string, mixed>>
     */
    public function handle(GetWorkflowHealthQuery $query): array
    {
        $since = now()->subDays(BusinessRules::CI_SUCCESS_WINDOW_DAYS);
        $repositories = Repository::visible()
            ->when($query->groupId, fn (Builder $q, int $id) => $q->whereHas('project.groups', fn (Builder $g) => $g->whereKey($id)))
            ->get(['id', 'name']);

        $health = [];

        foreach ($repositories as $repository) {
            $runs = WorkflowRun::query()->where('repository_id', $repository->id)
                ->where('run_started_at', '>=', $since)
                ->orderByDesc('run_started_at')
                ->get(['workflow_name', 'status', 'conclusion', 'run_started_at', 'id']);

            foreach ($runs->groupBy('workflow_name') as $workflow => $items) {
                $completed = $items->filter(fn (WorkflowRun $r) => in_array($r->outcome(), ['ok', 'fail'], true));
                $ok = $completed->filter(fn (WorkflowRun $r) => $r->outcome() === 'ok')->count();
                /** @var WorkflowRun $latest */
                $latest = $items->first();

                $health[] = [
                    'repository_id' => $repository->id,
                    'repository' => $repository->name,
                    'workflow' => (string) $workflow,
                    'outcome' => $latest->outcome(),
                    'latest_run_id' => $latest->id,
                    'success_rate' => $completed->count() > 0 ? (int) round($ok * 100 / $completed->count()) : null,
                ];
            }
        }

        usort($health, fn (array $a, array $b) => [$a['outcome'] !== 'fail', $a['success_rate'] ?? 100] <=> [$b['outcome'] !== 'fail', $b['success_rate'] ?? 100]);

        return $health;
    }
}
