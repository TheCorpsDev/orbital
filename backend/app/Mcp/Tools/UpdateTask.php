<?php

namespace App\Mcp\Tools;

use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use App\Support\Tasks\TaskPayload;
use Illuminate\JsonSchema\Types\Type;
use Laravel\Mcp\Server\Attributes\Name;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use Laravel\Mcp\Server\Attributes\Description;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use App\Http\Resources\Api\V1\Tasks\TaskResource;
use App\Http\Requests\Api\V1\Tasks\UpdateTaskRequest;
use Laravel\Mcp\Server\Tools\Annotations\IsIdempotent;
use App\CQRS\Domains\Tasks\Queries\GetTask\GetTaskQuery;
use App\CQRS\Domains\Tasks\Commands\UpdateTask\UpdateTaskCommand;

/**
 * Modifica un task: testo, priorità, tipo, colonna o progetto.
 */
#[Name('update_task')]
#[Description('Update a task: title, description, priority, type, status or board column (to move it), project or area. Only the given fields change.')]
#[IsIdempotent]
class UpdateTask extends TaskWriteTool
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

        $data = $request->validate(['task_id' => ['required', 'integer', 'exists:tasks,id'], ...(new UpdateTaskRequest)->rules()]);
        $task = (int) $data['task_id'];

        CommandBus::dispatch(new UpdateTaskCommand(taskId: $task, changes: TaskPayload::changes($data), applyToGroup: (bool) ($data['apply_to_group'] ?? false)));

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
            'project_id' => $schema->integer()->description('Move the task to this project.'),
            'area_id' => $schema->integer()->description('Move the task to this area.'),
            'title' => $schema->string()->description('Short imperative title, in the user language (Italian by default).'),
            'description' => $schema->string()->nullable(),
            'status' => $schema->string()->enum(['todo', 'in_progress', 'review', 'done', 'released'])->description('Meaning of the target column; the task goes to the board column with this meaning.'),
            'board_column_id' => $schema->integer()->description('Exact column (see list_boards); wins over status.'),
            'priority' => $schema->string()->enum(['low', 'medium', 'high']),
            'type' => $schema->string()->enum(['fix', 'feature'])->description('Default fix.'),
            'apply_to_group' => $schema->boolean()->description('For multi-project copies: also change title, description, priority and type of the other copies.'),
        ];
    }
}
