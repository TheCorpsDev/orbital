<?php

namespace App\Http\Controllers\Api\V1\Tasks;

use App\Support\Pagination;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\UploadedFile;
use App\Support\Tasks\Attachments;
use App\Support\Tasks\TaskPayload;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Resources\Api\V1\Tasks\TaskResource;
use App\Http\Requests\Api\V1\Tasks\MoveTaskRequest;
use App\Http\Requests\Api\V1\Tasks\ListTasksRequest;
use App\Http\Requests\Api\V1\Tasks\StoreTaskRequest;
use App\Http\Requests\Api\V1\Tasks\BoardTasksRequest;
use App\Http\Requests\Api\V1\Tasks\UpdateTaskRequest;
use Symfony\Component\HttpFoundation\StreamedResponse;
use App\CQRS\Domains\Tasks\Queries\GetTask\GetTaskQuery;
use App\Http\Requests\Api\V1\Tasks\ChecklistItemRequest;
use App\Http\Resources\Api\V1\Tasks\TaskSummaryResource;
use App\Http\Requests\Api\V1\Tasks\TaskAttachmentRequest;
use App\Http\Requests\Api\V1\Tasks\ReorderChecklistRequest;
use App\CQRS\Domains\Tasks\Queries\ListTasks\ListTasksQuery;
use App\CQRS\Domains\Tasks\Commands\MoveTask\MoveTaskCommand;
use App\Http\Resources\Api\V1\Tasks\BoardColumnTasksResource;
use App\CQRS\Domains\Tasks\Commands\DeleteTask\DeleteTaskCommand;
use App\CQRS\Domains\Tasks\Commands\UpdateTask\UpdateTaskCommand;
use App\CQRS\Domains\Tasks\Queries\GetBoardTasks\GetBoardTasksQuery;
use App\CQRS\Domains\Tasks\Queries\GetTaskSummary\GetTaskSummaryQuery;
use App\CQRS\Domains\Tasks\Commands\CreateTaskGroup\CreateTaskGroupCommand;
use App\CQRS\Domains\Tasks\Queries\GetTaskAttachment\GetTaskAttachmentQuery;
use App\CQRS\Domains\Tasks\Commands\AddChecklistItem\AddChecklistItemCommand;
use App\CQRS\Domains\Tasks\Commands\ReorderChecklist\ReorderChecklistCommand;
use App\CQRS\Domains\Tasks\Commands\AddTaskAttachment\AddTaskAttachmentCommand;
use App\CQRS\Domains\Tasks\Commands\DeleteChecklistItem\DeleteChecklistItemCommand;
use App\CQRS\Domains\Tasks\Commands\UpdateChecklistItem\UpdateChecklistItemCommand;
use App\CQRS\Domains\Tasks\Commands\DeleteTaskAttachment\DeleteTaskAttachmentCommand;

/**
 * Board: task, spostamenti e checklist.
 */
class TaskController extends Controller
{
    use ApiResponse;

    /**
     * Elenco dei task filtrati, una pagina alla volta.
     *
     * @param ListTasksRequest $request Filtri.
     *
     * @return JsonResponse
     */
    public function index(ListTasksRequest $request): JsonResponse
    {
        $filters = collect($request->validated())->filter(fn ($v) => $v !== null && $v !== '')->all();
        foreach (['project_id', 'area_id', 'group_id', 'limit', 'offset'] as $key) {
            if (isset($filters[$key])) {
                $filters[$key] = (int) $filters[$key];
            }
        }
        foreach (['project_ids', 'area_ids', 'group_ids'] as $key) {
            if (isset($filters[$key])) {
                $filters[$key] = array_map('intval', $filters[$key]);
            }
        }

        $filters['limit'] ??= Pagination::LIST_MAX;

        return $this->success(data: TaskResource::collection(QueryBus::dispatch(new ListTasksQuery(filters: $filters))));
    }

    /**
     * Riepilogo per la Panoramica: task per stato e i primi di ciascuno.
     *
     * @return JsonResponse
     */
    public function summary(): JsonResponse
    {
        return $this->success(data: new TaskSummaryResource(QueryBus::dispatch(new GetTaskSummaryQuery(rows: Pagination::TASK_SUMMARY_ROWS))));
    }

    /**
     * Kanban: colonne della board con totale e prima pagina di task.
     *
     * @param BoardTasksRequest $request Board, filtri e pagine.
     *
     * @return JsonResponse
     */
    public function board(BoardTasksRequest $request): JsonResponse
    {
        $data = $request->validated();
        $projectIds = array_map('intval', $data['project_ids'] ?? []);
        $areaIds = array_map('intval', $data['area_ids'] ?? []);
        $filters = array_filter([
            'group_id' => isset($data['group_id']) ? (int) $data['group_id'] : null,
            'group_ids' => array_map('intval', $data['group_ids'] ?? []),
            'priority' => $data['priority'] ?? null,
            'priorities' => $data['priorities'] ?? [],
            'types' => $data['types'] ?? [],
            'statuses' => $data['statuses'] ?? [],
            'search' => $data['search'] ?? null,
        ], fn ($v) => $v !== null && $v !== '' && $v !== []);

        // Le colonne sono quelle del progetto o dell'area se ne è scelto uno solo, altrimenti quelle generali.
        $singleProject = isset($data['project_id']) ? (int) $data['project_id'] : (count($projectIds) === 1 && $areaIds === [] ? $projectIds[0] : null);
        $singleArea = isset($data['area_id']) ? (int) $data['area_id'] : (count($areaIds) === 1 && $projectIds === [] ? $areaIds[0] : null);
        if (! isset($data['project_id']) && ! isset($data['area_id']) && $singleProject === null && $singleArea === null) {
            $filters = [...$filters, ...array_filter(['project_ids' => $projectIds, 'area_ids' => $areaIds], fn ($v) => $v !== [])];
        }

        $columns = QueryBus::dispatch(new GetBoardTasksQuery(
            projectId: $singleProject,
            filters: $filters,
            areaId: $singleArea,
            perColumn: (int) ($data['per_column'] ?? Pagination::BOARD_COLUMN_PAGE),
            limits: array_map('intval', $data['limits'] ?? []),
        ));

        return $this->success(data: BoardColumnTasksResource::collection($columns));
    }

    /**
     * Dettaglio di un task.
     *
     * @param int $task Identificativo del task.
     *
     * @return JsonResponse
     */
    public function show(int $task): JsonResponse
    {
        return $this->success(data: new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $task))));
    }

    /**
     * Crea un task.
     *
     * @param StoreTaskRequest $request Dati del task.
     *
     * @return JsonResponse
     */
    public function store(StoreTaskRequest $request): JsonResponse
    {
        $command = TaskPayload::create($request->validated());

        // Più progetti: una copia per progetto in un gruppo; risponde con la prima, che elenca le altre.
        if ($command instanceof CreateTaskGroupCommand) {
            $tasks = CommandBus::dispatch($command);

            return $this->created(data: new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $tasks[0]->id))), message: trans('tasks.group_created', ['count' => count($tasks)]));
        }

        $task = CommandBus::dispatch($command);

        return $this->created(data: new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $task->id))), message: trans('tasks.created'));
    }

    /**
     * Modifica un task.
     *
     * @param UpdateTaskRequest $request Modifiche.
     * @param int $task Identificativo del task.
     *
     * @return JsonResponse
     */
    public function update(UpdateTaskRequest $request, int $task): JsonResponse
    {
        $data = $request->validated();
        $changes = TaskPayload::changes($data);

        CommandBus::dispatch(new UpdateTaskCommand(taskId: $task, changes: $changes, applyToGroup: (bool) ($data['apply_to_group'] ?? false)));

        return $this->success(data: new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $task))), message: trans('tasks.updated'));
    }

    /**
     * Sposta un task (trascinamento in Kanban).
     *
     * @param MoveTaskRequest $request Colonna e posizione.
     * @param int $task Identificativo del task.
     *
     * @return JsonResponse
     */
    public function move(MoveTaskRequest $request, int $task): JsonResponse
    {
        CommandBus::dispatch(new MoveTaskCommand(
            taskId: $task,
            boardColumnId: (int) $request->validated('board_column_id'),
            position: (int) $request->validated('position'),
            beforeId: $request->validated('before_id') === null ? null : (int) $request->validated('before_id'),
            afterId: $request->validated('after_id') === null ? null : (int) $request->validated('after_id'),
        ));

        return $this->success(message: trans('tasks.moved'));
    }

    /**
     * Elimina un task.
     *
     * @param int $task Identificativo del task.
     *
     * @return JsonResponse
     */
    public function destroy(int $task): JsonResponse
    {
        CommandBus::dispatch(new DeleteTaskCommand(taskId: $task));

        return $this->success(message: trans('tasks.deleted'));
    }

    /**
     * Aggiunge una voce alla checklist.
     *
     * @param ChecklistItemRequest $request Testo.
     * @param int $task Identificativo del task.
     *
     * @return JsonResponse
     */
    public function addChecklistItem(ChecklistItemRequest $request, int $task): JsonResponse
    {
        CommandBus::dispatch(new AddChecklistItemCommand(taskId: $task, text: trim((string) $request->validated('text'))));

        return $this->created(data: new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $task))));
    }

    /**
     * Salva l'ordine delle voci della checklist.
     *
     * @param ReorderChecklistRequest $request Voci nel nuovo ordine.
     * @param int $task Identificativo del task.
     *
     * @return JsonResponse
     */
    public function reorderChecklist(ReorderChecklistRequest $request, int $task): JsonResponse
    {
        CommandBus::dispatch(new ReorderChecklistCommand(taskId: $task, itemIds: array_map('intval', $request->validated('item_ids'))));

        return $this->success(data: new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $task))));
    }

    /**
     * Spunta o rinomina una voce della checklist.
     *
     * @param ChecklistItemRequest $request Modifiche.
     * @param int $task Identificativo del task.
     * @param int $item Identificativo della voce.
     *
     * @return JsonResponse
     */
    public function updateChecklistItem(ChecklistItemRequest $request, int $task, int $item): JsonResponse
    {
        $done = $request->validated('done');
        $text = $request->validated('text');

        CommandBus::dispatch(new UpdateChecklistItemCommand(
            itemId: $item,
            done: $done === null ? null : (bool) $done,
            text: is_string($text) ? trim($text) : null,
        ));

        return $this->success(data: new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $task))));
    }

    /**
     * Elimina una voce della checklist.
     *
     * @param int $task Identificativo del task.
     * @param int $item Identificativo della voce.
     *
     * @return JsonResponse
     */
    public function deleteChecklistItem(int $task, int $item): JsonResponse
    {
        CommandBus::dispatch(new DeleteChecklistItemCommand(itemId: $item));

        return $this->success(data: new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $task))));
    }

    /**
     * Allega un file al task.
     *
     * @param TaskAttachmentRequest $request File.
     * @param int $task Identificativo del task.
     *
     * @return JsonResponse
     */
    public function addAttachment(TaskAttachmentRequest $request, int $task): JsonResponse
    {
        /** @var UploadedFile $file */
        $file = $request->file('file');
        CommandBus::dispatch(new AddTaskAttachmentCommand(taskId: $task, file: $file));

        return $this->created(data: new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $task))), message: trans('tasks.attachment_added'));
    }

    /**
     * Toglie un allegato.
     *
     * @param int $task Identificativo del task.
     * @param int $attachment Identificativo dell'allegato.
     *
     * @return JsonResponse
     */
    public function deleteAttachment(int $task, int $attachment): JsonResponse
    {
        CommandBus::dispatch(new DeleteTaskAttachmentCommand(taskId: $task, attachmentId: $attachment));

        return $this->success(data: new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $task))), message: trans('tasks.attachment_deleted'));
    }

    /**
     * Restituisce il file di un allegato tramite link firmato: immagini e PDF si aprono nel browser, il resto si scarica.
     *
     * @param int $task Identificativo del task.
     * @param int $attachment Identificativo dell'allegato.
     *
     * @return StreamedResponse
     */
    public function showAttachment(int $task, int $attachment): StreamedResponse
    {
        return Attachments::response(QueryBus::dispatch(new GetTaskAttachmentQuery(taskId: $task, attachmentId: $attachment)));
    }
}
