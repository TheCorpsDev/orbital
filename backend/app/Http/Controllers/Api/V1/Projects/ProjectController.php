<?php

namespace App\Http\Controllers\Api\V1\Projects;

use App\Enums\GroupColor;
use App\Enums\MergeMethod;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use App\Support\Projects\Logos;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\UploadedFile;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use Symfony\Component\HttpFoundation\StreamedResponse;
use App\Http\Resources\Api\V1\Projects\ProjectResource;
use App\Http\Requests\Api\V1\Projects\ProjectLogoRequest;
use App\Http\Requests\Api\V1\Projects\StoreProjectRequest;
use App\Http\Resources\Api\V1\Projects\ProjectListResource;
use App\Http\Requests\Api\V1\Projects\ReorderProjectsRequest;
use App\CQRS\Domains\Projects\Queries\GetProject\GetProjectQuery;
use App\CQRS\Domains\Sync\Commands\SyncProject\SyncProjectCommand;
use App\CQRS\Domains\Projects\Queries\GetOverview\GetOverviewQuery;
use App\Http\Requests\Api\V1\Projects\UpdateProjectSettingsRequest;
use App\CQRS\Domains\Projects\Queries\ListProjects\ListProjectsQuery;
use App\CQRS\Domains\Projects\Queries\GetProjectInfo\GetProjectInfoQuery;
use App\CQRS\Domains\Projects\Queries\GetProjectLogo\GetProjectLogoQuery;
use App\CQRS\Domains\Projects\Commands\CreateProject\CreateProjectCommand;
use App\CQRS\Domains\Projects\Commands\DeleteProject\DeleteProjectCommand;
use App\CQRS\Domains\Projects\Commands\UpdateProject\UpdateProjectCommand;
use App\CQRS\Domains\Projects\Commands\SetProjectLogo\SetProjectLogoCommand;
use App\CQRS\Domains\Projects\Commands\ReorderProjects\ReorderProjectsCommand;
use App\CQRS\Domains\Projects\Commands\RemoveProjectLogo\RemoveProjectLogoCommand;
use App\CQRS\Domains\Sync\Commands\QueueRepositorySync\QueueRepositorySyncCommand;
use App\CQRS\Domains\Projects\Commands\UpdateProjectSettings\UpdateProjectSettingsCommand;

/**
 * Progetti: Panoramica, Dettaglio, gestione (Impostazioni › Progetti), logo e sincronizzazione.
 */
class ProjectController extends Controller
{
    use ApiResponse;

    /**
     * Dati della Panoramica.
     *
     * @return JsonResponse
     */
    public function overview(): JsonResponse
    {
        return $this->success(data: QueryBus::dispatch(new GetOverviewQuery));
    }

    /**
     * Accoda la sincronizzazione di tutti i repository (bottone Sincronizza della Panoramica).
     *
     * @return JsonResponse
     */
    public function syncAll(): JsonResponse
    {
        $count = CommandBus::dispatch(new QueueRepositorySyncCommand(force: true));

        return $this->success(data: ['queued' => $count], message: trans('sync.started'));
    }

    /**
     * Elenco dei progetti con repository e ruoli.
     *
     * @return JsonResponse
     */
    public function index(): JsonResponse
    {
        return $this->success(data: ProjectListResource::collection(QueryBus::dispatch(new ListProjectsQuery)));
    }

    /**
     * Salva l'ordine personale dei progetti.
     *
     * @param ReorderProjectsRequest $request Progetti nel nuovo ordine.
     *
     * @return JsonResponse
     */
    public function reorder(ReorderProjectsRequest $request): JsonResponse
    {
        CommandBus::dispatch(new ReorderProjectsCommand(projectIds: array_map('intval', $request->validated('project_ids'))));

        return $this->success(message: trans('projects.reordered'));
    }

    /**
     * Crea un progetto, eventualmente spostandoci subito dei repository.
     *
     * @param StoreProjectRequest $request Dati del progetto.
     *
     * @return JsonResponse
     */
    public function store(StoreProjectRequest $request): JsonResponse
    {
        $data = $request->validated();

        $project = CommandBus::dispatch(new CreateProjectCommand(
            name: $data['name'],
            color: isset($data['color']) ? GroupColor::from($data['color']) : null,
            groupIds: array_map('intval', $data['group_ids'] ?? []),
            repositoryIds: array_map('intval', $data['repository_ids'] ?? []),
        ));

        return $this->created(data: new ProjectListResource($project), message: trans('projects.created'));
    }

    /**
     * Modifica nome, descrizione, colore o insiemi di un progetto.
     *
     * @param StoreProjectRequest $request Modifiche.
     * @param int $project Identificativo del progetto.
     *
     * @return JsonResponse
     */
    public function update(StoreProjectRequest $request, int $project): JsonResponse
    {
        $data = $request->validated();

        $updated = CommandBus::dispatch(new UpdateProjectCommand(
            projectId: $project,
            name: $data['name'] ?? null,
            changeDescription: array_key_exists('description', $data),
            description: $data['description'] ?? null,
            changeColor: array_key_exists('color', $data),
            color: isset($data['color']) ? GroupColor::from($data['color']) : null,
            groupIds: isset($data['group_ids']) ? array_map('intval', $data['group_ids']) : null,
        ));

        return $this->success(data: new ProjectListResource($updated), message: trans('projects.updated'));
    }

    /**
     * Elimina un progetto senza repository, con la sua board e i suoi task.
     *
     * @param int $project Identificativo del progetto.
     *
     * @return JsonResponse
     */
    public function destroy(int $project): JsonResponse
    {
        CommandBus::dispatch(new DeleteProjectCommand(projectId: $project));

        return $this->success(message: trans('projects.deleted'));
    }

    /**
     * Carica o sostituisce il logo del progetto.
     *
     * @param ProjectLogoRequest $request File del logo.
     * @param int $project Identificativo del progetto.
     *
     * @return JsonResponse
     */
    public function uploadLogo(ProjectLogoRequest $request, int $project): JsonResponse
    {
        /** @var UploadedFile $file */
        $file = $request->file('logo');

        return $this->success(data: new ProjectListResource(CommandBus::dispatch(new SetProjectLogoCommand(projectId: $project, file: $file))), message: trans('projects.logo_saved'));
    }

    /**
     * Toglie il logo: il progetto torna all'iniziale colorata.
     *
     * @param int $project Identificativo del progetto.
     *
     * @return JsonResponse
     */
    public function removeLogo(int $project): JsonResponse
    {
        return $this->success(data: new ProjectListResource(CommandBus::dispatch(new RemoveProjectLogoCommand(projectId: $project))), message: trans('projects.logo_removed'));
    }

    /**
     * Immagine del logo (link firmato a tempo, senza token).
     *
     * @param int $project Identificativo del progetto.
     *
     * @return StreamedResponse
     */
    public function logo(int $project): StreamedResponse
    {
        return Logos::response(QueryBus::dispatch(new GetProjectLogoQuery(projectId: $project)));
    }

    /**
     * Dettaglio di un progetto: somma i suoi repository.
     *
     * @param int $project Identificativo del progetto.
     *
     * @return JsonResponse
     */
    public function show(int $project): JsonResponse
    {
        return $this->success(data: new ProjectResource(QueryBus::dispatch(new GetProjectQuery(projectId: $project))));
    }

    /**
     * Scheda Info: dati di un repository del progetto letti da GitHub (?repository=ID, predefinito quello di codice;
     * in cache per qualche minuto, ?aggiorna=1 li rilegge).
     *
     * @param Request $request Richiesta.
     * @param int $project Identificativo del progetto.
     *
     * @return JsonResponse
     */
    public function info(Request $request, int $project): JsonResponse
    {
        $repository = $request->integer('repository');

        return $this->success(data: QueryBus::dispatch(new GetProjectInfoQuery(
            projectId: $project,
            repositoryId: $repository > 0 ? $repository : null,
            fresh: $request->boolean('aggiorna'),
        )));
    }

    /**
     * Sincronizza subito tutti i repository del progetto e ne restituisce il dettaglio aggiornato.
     *
     * @param int $project Identificativo del progetto.
     *
     * @return JsonResponse
     */
    public function sync(int $project): JsonResponse
    {
        CommandBus::dispatch(new SyncProjectCommand(projectId: $project));

        return $this->success(
            data: new ProjectResource(QueryBus::dispatch(new GetProjectQuery(projectId: $project))),
            message: trans('sync.project_synced'),
        );
    }

    /**
     * Salva le impostazioni di un repository e restituisce il dettaglio del suo progetto.
     *
     * @param UpdateProjectSettingsRequest $request Modifiche.
     * @param int $repository Identificativo del repository.
     *
     * @return JsonResponse
     */
    public function updateSettings(UpdateProjectSettingsRequest $request, int $repository): JsonResponse
    {
        $data = $request->validated();
        $bool = fn (string $key) => array_key_exists($key, $data) ? (bool) $data[$key] : null;

        $updated = CommandBus::dispatch(new UpdateProjectSettingsCommand(
            repositoryId: $repository,
            autoMerge: $bool('auto_merge'),
            telegramAlerts: $bool('telegram_alerts'),
            groupDependabot: $bool('group_dependabot'),
            followDeploy: $bool('follow_deploy'),
            mergeMethod: isset($data['merge_method']) ? MergeMethod::from($data['merge_method']) : null,
            deployWorkflow: array_key_exists('deploy_workflow', $data) ? (string) $data['deploy_workflow'] : null,
            archived: $bool('archived'),
        ));

        return $this->success(
            data: new ProjectResource(QueryBus::dispatch(new GetProjectQuery(projectId: (int) $updated->project_id))),
            message: trans('sync.project_settings_saved'),
        );
    }
}
