<?php

namespace App\Http\Controllers\Api\V1\Repositories;

use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Resources\Api\V1\Repositories\RepositoryResource;
use App\Http\Requests\Api\V1\Repositories\ListRepositoriesRequest;
use App\Http\Requests\Api\V1\Repositories\UpdateRepositoryRequest;
use App\Http\Requests\Api\V1\Repositories\SaveRepositorySelectionRequest;
use App\CQRS\Domains\Repositories\Queries\ListRepositories\ListRepositoriesQuery;
use App\CQRS\Domains\Repositories\Commands\UpdateRepository\UpdateRepositoryCommand;
use App\CQRS\Domains\Repositories\Commands\SaveRepositorySelection\SaveRepositorySelectionCommand;

/**
 * Repository accessibili: elenco, stato "seguito", insiemi e selezione in blocco.
 */
class RepositoryController extends Controller
{
    use ApiResponse;

    /**
     * Elenco dei repository con filtri.
     *
     * @param ListRepositoriesRequest $request Filtri.
     *
     * @return JsonResponse
     */
    public function index(ListRepositoriesRequest $request): JsonResponse
    {
        $followed = $request->validated('followed');

        $repositories = QueryBus::dispatch(new ListRepositoriesQuery(
            search: $request->validated('search'),
            followed: $followed === null ? null : (bool) $followed,
            groupId: $request->validated('group_id') !== null ? (int) $request->validated('group_id') : null,
        ));

        return $this->success(data: RepositoryResource::collection($repositories));
    }

    /**
     * Aggiorna stato "seguito" e insiemi di un repository.
     *
     * @param UpdateRepositoryRequest $request Modifiche.
     * @param int $repository Identificativo del repository.
     *
     * @return JsonResponse
     */
    public function update(UpdateRepositoryRequest $request, int $repository): JsonResponse
    {
        $groupIds = $request->validated('group_ids');

        $updated = CommandBus::dispatch(new UpdateRepositoryCommand(
            repositoryId: $repository,
            isFollowed: $request->has('is_followed') ? (bool) $request->validated('is_followed') : null,
            groupIds: is_array($groupIds) ? array_map('intval', $groupIds) : null,
            projectId: $request->has('project_id') ? (int) $request->validated('project_id') : null,
            ownProject: $request->boolean('own_project'),
            roleId: $request->validated('role_id') !== null ? (int) $request->validated('role_id') : null,
        ));

        return $this->success(data: new RepositoryResource($updated), message: trans('common.updated'));
    }

    /**
     * Salva in blocco la selezione del primo avvio.
     *
     * @param SaveRepositorySelectionRequest $request Scelte per ogni repository.
     *
     * @return JsonResponse
     */
    public function saveSelection(SaveRepositorySelectionRequest $request): JsonResponse
    {
        $items = array_map(fn (array $item) => [
            'id' => (int) $item['id'],
            'is_followed' => (bool) $item['is_followed'],
            'group_ids' => array_map('intval', $item['group_ids']),
        ], $request->validated('items'));

        $count = CommandBus::dispatch(new SaveRepositorySelectionCommand(items: array_values($items)));

        return $this->success(data: ['followed_repositories_count' => $count], message: trans('common.updated'));
    }
}
