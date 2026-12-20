<?php

namespace App\Http\Controllers\Api\V1\Uptime;

use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Resources\Api\V1\Uptime\UptimeKumaResource;
use App\Http\Requests\Api\V1\Uptime\SaveUptimeKumaRequest;
use App\Http\Resources\Api\V1\Uptime\UptimeMonitorResource;
use App\Http\Requests\Api\V1\Uptime\LinkUptimeMonitorRequest;
use App\Http\Requests\Api\V1\Uptime\ListUptimeMonitorsRequest;
use App\CQRS\Domains\Uptime\Queries\GetUptimeKuma\GetUptimeKumaQuery;
use App\CQRS\Domains\Uptime\Commands\SaveUptimeKuma\SaveUptimeKumaCommand;
use App\CQRS\Domains\Uptime\Commands\CheckUptimeKuma\CheckUptimeKumaCommand;
use App\CQRS\Domains\Uptime\Queries\ListUptimeMonitors\ListUptimeMonitorsQuery;
use App\CQRS\Domains\Uptime\Commands\LinkUptimeMonitor\LinkUptimeMonitorCommand;
use App\CQRS\Domains\Uptime\Commands\DisconnectUptimeKuma\DisconnectUptimeKumaCommand;

/**
 * Uptime Kuma: collegamento (indirizzo, chiave, intervallo), lettura su richiesta e monitor collegati ai progetti.
 */
class UptimeKumaController extends Controller
{
    use ApiResponse;

    /**
     * Stato del collegamento.
     *
     * @return JsonResponse
     */
    public function show(): JsonResponse
    {
        return $this->success(data: $this->status());
    }

    /**
     * Collega Uptime Kuma o ne cambia le impostazioni.
     *
     * @param SaveUptimeKumaRequest $request Indirizzo, chiave e intervallo.
     *
     * @return JsonResponse
     */
    public function save(SaveUptimeKumaRequest $request): JsonResponse
    {
        CommandBus::dispatch(new SaveUptimeKumaCommand(
            url: (string) $request->validated('url'),
            apiKey: $request->validated('api_key'),
            intervalMinutes: (int) $request->validated('interval_minutes'),
        ));

        return $this->success(data: $this->status(), message: trans('uptime.saved'));
    }

    /**
     * Scollega Uptime Kuma.
     *
     * @return JsonResponse
     */
    public function destroy(): JsonResponse
    {
        CommandBus::dispatch(new DisconnectUptimeKumaCommand);

        return $this->success(data: $this->status(), message: trans('uptime.disconnected'));
    }

    /**
     * Legge subito lo stato dei monitor («Prova ora»).
     *
     * @return JsonResponse
     */
    public function check(): JsonResponse
    {
        CommandBus::dispatch(new CheckUptimeKumaCommand(force: true));

        $status = $this->status();
        $error = $status->resource->connection->error;

        return $this->success(
            data: $status,
            message: $error ? trans('uptime.errors.' . $error->value) : trans_choice('uptime.checked', $status->resource->monitorsCount, ['count' => $status->resource->monitorsCount]),
        );
    }

    /**
     * Monitor con uptime e ultimi controlli, eventualmente di un solo progetto.
     *
     * @param ListUptimeMonitorsRequest $request Filtro per progetto.
     *
     * @return JsonResponse
     */
    public function monitors(ListUptimeMonitorsRequest $request): JsonResponse
    {
        $projectId = $request->validated('project_id');

        return $this->success(data: UptimeMonitorResource::collection(QueryBus::dispatch(new ListUptimeMonitorsQuery(projectId: $projectId !== null ? (int) $projectId : null))));
    }

    /**
     * Collega un monitor a un progetto o lo scollega.
     *
     * @param LinkUptimeMonitorRequest $request Progetto.
     * @param int $monitor Monitor.
     *
     * @return JsonResponse
     */
    public function link(LinkUptimeMonitorRequest $request, int $monitor): JsonResponse
    {
        $projectId = $request->validated('project_id');

        $linked = CommandBus::dispatch(new LinkUptimeMonitorCommand(monitorId: $monitor, projectId: $projectId !== null ? (int) $projectId : null));

        if ($linked === null) {
            return $this->success(data: null, message: trans('uptime.unlinked'));
        }

        $data = QueryBus::dispatch(new ListUptimeMonitorsQuery(monitorId: $monitor));

        return $this->success(data: new UptimeMonitorResource($data[0]), message: trans($projectId !== null ? 'uptime.linked' : 'uptime.unlinked'));
    }

    /**
     * Collegamento con i conteggi dei monitor.
     *
     * @return UptimeKumaResource
     */
    private function status(): UptimeKumaResource
    {
        return new UptimeKumaResource(QueryBus::dispatch(new GetUptimeKumaQuery));
    }
}
