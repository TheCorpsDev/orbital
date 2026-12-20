<?php

namespace App\Http\Controllers\Api\V1\GitHub;

use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Resources\Api\V1\GitHub\InstallationResource;
use App\Http\Resources\Api\V1\GitHub\GitHubAppStatusResource;
use App\Http\Requests\Api\V1\GitHub\ConnectInstallationRequest;
use App\CQRS\Domains\GitHub\Queries\GetGitHubAppStatus\GetGitHubAppStatusQuery;
use App\CQRS\Domains\GitHub\Commands\ConnectInstallation\ConnectInstallationCommand;
use App\CQRS\Domains\GitHub\Commands\SyncInstallationRepositories\SyncInstallationRepositoriesCommand;

/**
 * Collegamento della GitHub App: stato, nuova installazione e risincronizzazione dei repository.
 */
class GitHubAppController extends Controller
{
    use ApiResponse;

    /**
     * Stato della GitHub App.
     *
     * @return JsonResponse
     */
    public function show(): JsonResponse
    {
        return $this->success(data: new GitHubAppStatusResource(QueryBus::dispatch(new GetGitHubAppStatusQuery)));
    }

    /**
     * Collega l'installazione indicata da GitHub dopo l'installazione dell'app.
     *
     * @param ConnectInstallationRequest $request Identificativo dell'installazione.
     *
     * @return JsonResponse
     */
    public function connect(ConnectInstallationRequest $request): JsonResponse
    {
        $installation = CommandBus::dispatch(new ConnectInstallationCommand(
            githubInstallationId: (int) $request->validated('installation_id'),
        ));

        return $this->created(data: new InstallationResource($installation), message: trans('github.installation_connected'));
    }

    /**
     * Risincronizza i repository di un'installazione.
     *
     * @param int $installation Identificativo locale dell'installazione.
     *
     * @return JsonResponse
     */
    public function sync(int $installation): JsonResponse
    {
        $count = CommandBus::dispatch(new SyncInstallationRepositoriesCommand(installationId: $installation));

        return $this->success(data: ['repositories_count' => $count], message: trans('github.installation_synced'));
    }
}
