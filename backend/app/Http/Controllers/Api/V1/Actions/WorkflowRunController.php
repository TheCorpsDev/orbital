<?php

namespace App\Http\Controllers\Api\V1\Actions;

use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Requests\Api\V1\Lists\ListRequest;
use App\Http\Requests\Api\V1\Actions\RerunRequest;
use App\Http\Resources\Api\V1\Actions\WorkflowRunResource;
use App\CQRS\Domains\Actions\Queries\GetJobLog\GetJobLogQuery;
use App\Http\Resources\Api\V1\Actions\WorkflowRunDetailResource;
use App\CQRS\Domains\Actions\Queries\GetWorkflowRun\GetWorkflowRunQuery;
use App\CQRS\Domains\Actions\Queries\ListWorkflowRuns\ListWorkflowRunsQuery;
use App\CQRS\Domains\Actions\Queries\GetWorkflowHealth\GetWorkflowHealthQuery;
use App\CQRS\Domains\Actions\Commands\CancelWorkflowRun\CancelWorkflowRunCommand;
use App\CQRS\Domains\Actions\Commands\RerunWorkflowRuns\RerunWorkflowRunsCommand;

/**
 * GitHub Actions: elenco, salute dei workflow, dettaglio con log, riesecuzione e annullamento.
 */
class WorkflowRunController extends Controller
{
    use ApiResponse;

    /**
     * Elenco filtrato.
     *
     * @param ListRequest $request Filtri.
     *
     * @return JsonResponse
     */
    public function index(ListRequest $request): JsonResponse
    {
        $items = QueryBus::dispatch(new ListWorkflowRunsQuery(
            repositoryId: $request->validated('repository_id') !== null ? (int) $request->validated('repository_id') : null,
            projectId: $request->validated('project_id') !== null ? (int) $request->validated('project_id') : null,
            groupId: $request->validated('group_id') !== null ? (int) $request->validated('group_id') : null,
            filters: $request->filters(),
            limit: (int) $request->validated('limit', 100),
        ));

        return $this->success(data: WorkflowRunResource::collection($items));
    }

    /**
     * Salute dei workflow (ultimo esito e successo a 30 giorni).
     *
     * @param Request $request Filtro opzionale group_id.
     *
     * @return JsonResponse
     */
    public function health(Request $request): JsonResponse
    {
        $groupId = $request->integer('group_id');

        return $this->success(data: QueryBus::dispatch(new GetWorkflowHealthQuery(groupId: $groupId > 0 ? $groupId : null)));
    }

    /**
     * Dettaglio di un'esecuzione con job e artefatti.
     *
     * @param int $run Identificativo dell'esecuzione.
     *
     * @return JsonResponse
     */
    public function show(int $run): JsonResponse
    {
        return $this->success(data: new WorkflowRunDetailResource(QueryBus::dispatch(new GetWorkflowRunQuery(runId: $run))));
    }

    /**
     * Log di un job diviso per step.
     *
     * @param int $run Identificativo dell'esecuzione.
     * @param int $job Identificativo GitHub del job.
     *
     * @return JsonResponse
     */
    public function log(int $run, int $job): JsonResponse
    {
        return $this->success(data: QueryBus::dispatch(new GetJobLogQuery(runId: $run, jobId: $job)));
    }

    /**
     * Riesegue una o più esecuzioni.
     *
     * @param RerunRequest $request Esecuzioni e modalità.
     *
     * @return JsonResponse
     */
    public function rerun(RerunRequest $request): JsonResponse
    {
        $count = CommandBus::dispatch(new RerunWorkflowRunsCommand(
            runIds: array_values(array_map('intval', (array) $request->validated('ids'))),
            failedOnly: (bool) $request->validated('failed_only', false),
        ));

        return $this->success(data: ['count' => $count], message: trans_choice('actions.rerun', $count, ['count' => $count]));
    }

    /**
     * Annulla un'esecuzione in corso.
     *
     * @param int $run Identificativo dell'esecuzione.
     *
     * @return JsonResponse
     */
    public function cancel(int $run): JsonResponse
    {
        CommandBus::dispatch(new CancelWorkflowRunCommand(runId: $run));

        return $this->success(message: trans('actions.cancelled'));
    }
}
