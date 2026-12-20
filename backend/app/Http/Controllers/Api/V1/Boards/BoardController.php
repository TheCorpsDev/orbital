<?php

namespace App\Http\Controllers\Api\V1\Boards;

use App\Enums\GroupColor;
use App\Enums\TaskStatus;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Requests\Api\V1\Boards\StoreAreaRequest;
use App\Http\Requests\Api\V1\Boards\RenameBoardRequest;
use App\Http\Requests\Api\V1\Boards\StoreColumnRequest;
use App\Http\Requests\Api\V1\Boards\DeleteColumnRequest;
use App\Http\Requests\Api\V1\Boards\UpdateColumnRequest;
use App\Http\Requests\Api\V1\Boards\ReorderColumnsRequest;
use App\CQRS\Domains\Boards\Queries\GetBoards\GetBoardsQuery;
use App\CQRS\Domains\Boards\Commands\CreateArea\CreateAreaCommand;
use App\CQRS\Domains\Boards\Commands\DeleteArea\DeleteAreaCommand;
use App\CQRS\Domains\Boards\Commands\UpdateArea\UpdateAreaCommand;
use App\CQRS\Domains\Boards\Commands\RenameBoard\RenameBoardCommand;
use App\CQRS\Domains\Boards\Commands\CreateColumn\CreateColumnCommand;
use App\CQRS\Domains\Boards\Commands\DeleteColumn\DeleteColumnCommand;
use App\CQRS\Domains\Boards\Commands\UpdateColumn\UpdateColumnCommand;
use App\CQRS\Domains\Boards\Commands\ReorderColumns\ReorderColumnsCommand;
use App\CQRS\Domains\Boards\Commands\ResetProjectBoard\ResetProjectBoardCommand;
use App\CQRS\Domains\Boards\Commands\CustomizeProjectBoard\CustomizeProjectBoardCommand;

/**
 * Board personalizzabili: nome, colonne e colonne proprie dei progetti.
 * Ogni modifica restituisce lo stato aggiornato di tutte le board.
 */
class BoardController extends Controller
{
    use ApiResponse;

    /**
     * Board generale e dei progetti.
     *
     * @return JsonResponse
     */
    public function index(): JsonResponse
    {
        return $this->success(data: QueryBus::dispatch(new GetBoardsQuery));
    }

    /**
     * Rinomina una board.
     *
     * @param RenameBoardRequest $request Board e nome.
     *
     * @return JsonResponse
     */
    public function rename(RenameBoardRequest $request): JsonResponse
    {
        CommandBus::dispatch(new RenameBoardCommand(projectId: $this->projectId($request->validated('project_id')), name: trim((string) $request->validated('name')), areaId: $this->projectId($request->validated('area_id'))));

        return $this->boards('boards.renamed');
    }

    /**
     * Aggiunge una colonna.
     *
     * @param StoreColumnRequest $request Board, nome e significato.
     *
     * @return JsonResponse
     */
    public function storeColumn(StoreColumnRequest $request): JsonResponse
    {
        CommandBus::dispatch(new CreateColumnCommand(
            projectId: $this->projectId($request->validated('project_id')),
            name: trim((string) $request->validated('name')),
            category: TaskStatus::from((string) $request->validated('category')),
            color: is_string($request->validated('color')) ? GroupColor::from($request->validated('color')) : null,
            areaId: $this->projectId($request->validated('area_id')),
        ));

        return $this->boards('boards.column_created');
    }

    /**
     * Modifica una colonna.
     *
     * @param UpdateColumnRequest $request Nome o significato.
     * @param int $column Colonna.
     *
     * @return JsonResponse
     */
    public function updateColumn(UpdateColumnRequest $request, int $column): JsonResponse
    {
        $name = $request->validated('name');
        $category = $request->validated('category');
        $color = $request->validated('color');

        CommandBus::dispatch(new UpdateColumnCommand(
            columnId: $column,
            name: is_string($name) ? trim($name) : null,
            category: is_string($category) ? TaskStatus::from($category) : null,
            color: is_string($color) ? GroupColor::from($color) : null,
            autoColor: $request->has('color') && $color === null,
        ));

        return $this->boards('boards.column_updated');
    }

    /**
     * Elimina una colonna spostandone i task.
     *
     * @param DeleteColumnRequest $request Colonna di destinazione.
     * @param int $column Colonna da eliminare.
     *
     * @return JsonResponse
     */
    public function destroyColumn(DeleteColumnRequest $request, int $column): JsonResponse
    {
        CommandBus::dispatch(new DeleteColumnCommand(columnId: $column, moveToColumnId: (int) $request->validated('move_to')));

        return $this->boards('boards.column_deleted');
    }

    /**
     * Salva l'ordine delle colonne.
     *
     * @param ReorderColumnsRequest $request Board e ordine.
     *
     * @return JsonResponse
     */
    public function reorder(ReorderColumnsRequest $request): JsonResponse
    {
        CommandBus::dispatch(new ReorderColumnsCommand(
            projectId: $this->projectId($request->validated('project_id')),
            columnIds: array_values(array_map('intval', (array) $request->validated('column_ids'))),
            areaId: $this->projectId($request->validated('area_id')),
        ));

        return $this->boards('boards.columns_reordered');
    }

    /**
     * Dà al progetto colonne proprie.
     *
     * @param int $project Progetto.
     *
     * @return JsonResponse
     */
    public function customize(int $project): JsonResponse
    {
        CommandBus::dispatch(new CustomizeProjectBoardCommand(projectId: $project));

        return $this->boards('boards.customized');
    }

    /**
     * Riporta il progetto alle colonne generali.
     *
     * @param int $project Progetto.
     *
     * @return JsonResponse
     */
    public function reset(int $project): JsonResponse
    {
        CommandBus::dispatch(new ResetProjectBoardCommand(projectId: $project));

        return $this->boards('boards.reset');
    }

    /**
     * Crea un'area.
     *
     * @param StoreAreaRequest $request Nome e colore.
     *
     * @return JsonResponse
     */
    public function storeArea(StoreAreaRequest $request): JsonResponse
    {
        $color = $request->validated('color');
        CommandBus::dispatch(new CreateAreaCommand(name: (string) $request->validated('name'), color: is_string($color) ? GroupColor::from($color) : null));

        return $this->boards('boards.area_created');
    }

    /**
     * Rinomina un'area o ne cambia il colore.
     *
     * @param StoreAreaRequest $request Modifiche.
     * @param int $area Identificativo dell'area.
     *
     * @return JsonResponse
     */
    public function updateArea(StoreAreaRequest $request, int $area): JsonResponse
    {
        $name = $request->validated('name');
        $color = $request->validated('color');

        CommandBus::dispatch(new UpdateAreaCommand(
            areaId: $area,
            name: is_string($name) ? $name : null,
            changeColor: $request->has('color'),
            color: is_string($color) ? GroupColor::from($color) : null,
        ));

        return $this->boards('boards.area_updated');
    }

    /**
     * Elimina un'area con i suoi task.
     *
     * @param int $area Identificativo dell'area.
     *
     * @return JsonResponse
     */
    public function destroyArea(int $area): JsonResponse
    {
        CommandBus::dispatch(new DeleteAreaCommand(areaId: $area));

        return $this->boards('boards.area_deleted');
    }

    /**
     * Dà all'area colonne proprie, copiate da quelle generali.
     *
     * @param int $area Identificativo dell'area.
     *
     * @return JsonResponse
     */
    public function customizeArea(int $area): JsonResponse
    {
        CommandBus::dispatch(new CustomizeProjectBoardCommand(projectId: null, areaId: $area));

        return $this->boards('boards.customized');
    }

    /**
     * Riporta l'area alle colonne generali.
     *
     * @param int $area Identificativo dell'area.
     *
     * @return JsonResponse
     */
    public function resetArea(int $area): JsonResponse
    {
        CommandBus::dispatch(new ResetProjectBoardCommand(projectId: null, areaId: $area));

        return $this->boards('boards.reset_area');
    }

    /**
     * Risposta con tutte le board aggiornate.
     *
     * @param string $message Chiave del messaggio.
     *
     * @return JsonResponse
     */
    private function boards(string $message): JsonResponse
    {
        return $this->success(data: QueryBus::dispatch(new GetBoardsQuery), message: trans($message));
    }

    /**
     * Identificativo del progetto o null per la board generale.
     *
     * @param mixed $value Valore validato.
     *
     * @return int|null
     */
    private function projectId(mixed $value): ?int
    {
        return $value === null || $value === '' ? null : (int) $value;
    }
}
