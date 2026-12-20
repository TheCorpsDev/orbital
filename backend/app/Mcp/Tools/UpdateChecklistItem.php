<?php

namespace App\Mcp\Tools;

use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use App\Support\BusinessRules;
use Illuminate\JsonSchema\Types\Type;
use Laravel\Mcp\Server\Attributes\Name;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use Laravel\Mcp\Server\Attributes\Description;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use App\Http\Resources\Api\V1\Tasks\TaskResource;
use Laravel\Mcp\Server\Tools\Annotations\IsIdempotent;
use App\CQRS\Domains\Tasks\Queries\GetTask\GetTaskQuery;
use App\CQRS\Domains\Tasks\Commands\UpdateChecklistItem\UpdateChecklistItemCommand;

/**
 * Spunta, toglie la spunta o rinomina una voce della checklist.
 */
#[Name('update_checklist_item')]
#[Description('Check or uncheck a checklist item (done) or change its text. Item ids come from get_task.')]
#[IsIdempotent]
class UpdateChecklistItem extends TaskWriteTool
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
            'done' => ['sometimes', 'boolean'],
            'text' => ['sometimes', 'string', 'max:' . BusinessRules::TASK_TITLE_MAX_LENGTH],
        ]);
        $task = (int) $data['task_id'];
        $current = $this->resolve(new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $task))));
        if (! in_array((int) $data['item_id'], array_column((array) ($current['checklist'] ?? []), 'id'), true)) {
            return Response::error(trans('agents.item_not_found'));
        }

        CommandBus::dispatch(new UpdateChecklistItemCommand(
            itemId: (int) $data['item_id'],
            done: isset($data['done']) ? (bool) $data['done'] : null,
            text: isset($data['text']) ? trim((string) $data['text']) : null,
        ));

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
            'done' => $schema->boolean(),
            'text' => $schema->string(),
        ];
    }
}
