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
use App\CQRS\Domains\Tasks\Queries\GetTask\GetTaskQuery;
use App\CQRS\Domains\Tasks\Commands\AddChecklistItem\AddChecklistItemCommand;

/**
 * Aggiunge una voce in fondo alla checklist di un task.
 */
#[Name('add_checklist_item')]
#[Description('Add an item at the end of a task checklist.')]
class AddChecklistItem extends TaskWriteTool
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
            'text' => ['required', 'string', 'max:' . BusinessRules::TASK_TITLE_MAX_LENGTH],
        ]);
        $task = (int) $data['task_id'];
        CommandBus::dispatch(new AddChecklistItemCommand(taskId: $task, text: trim((string) $data['text'])));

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
            'text' => $schema->string()->required(),
        ];
    }
}
