<?php

namespace App\Mcp\Tools;

use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Illuminate\JsonSchema\Types\Type;
use Laravel\Mcp\Server\Attributes\Name;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use Laravel\Mcp\Server\Attributes\Description;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use App\Http\Resources\Api\V1\Tasks\TaskResource;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use App\CQRS\Domains\Tasks\Queries\GetTask\GetTaskQuery;
use App\CQRS\Domains\Tasks\Commands\DeleteChecklistItem\DeleteChecklistItemCommand;

/**
 * Toglie una voce dalla checklist di un task.
 */
#[Name('delete_checklist_item')]
#[Description('Remove an item from a task checklist.')]
#[IsDestructive]
class DeleteChecklistItem extends TaskWriteTool
{
    /**
     * Esegue lo strumento.
     *
     * @param Request $request Argomenti dell'agente.
     *
     * @return Response
     */
    public function handle(Request $request): Response
    {
        if ($denied = $this->denyIfReadOnly()) {
            return $denied;
        }

        $data = $request->validate([
            'task_id' => ['required', 'integer', 'exists:tasks,id'],
            'item_id' => ['required', 'integer'],
        ]);
        $task = (int) $data['task_id'];
        $current = $this->resolve(new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $task))));
        if (! in_array((int) $data['item_id'], array_column((array) ($current['checklist'] ?? []), 'id'), true)) {
            return Response::error(trans('agents.item_not_found'));
        }

        CommandBus::dispatch(new DeleteChecklistItemCommand(itemId: (int) $data['item_id']));

        return $this->json($this->resolve(new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $task)))));
    }

    /**
     * Parametri dello strumento.
     *
     * @param JsonSchema $schema Costruttore dello schema.
     *
     * @return array<string, Type>
     */
    public function schema(JsonSchema $schema): array
    {
        return [
            'task_id' => $schema->integer()->required(),
            'item_id' => $schema->integer()->required(),
        ];
    }
}
