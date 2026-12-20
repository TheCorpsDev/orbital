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
use App\Http\Requests\Api\V1\Tasks\StoreTaskRequest;
use App\CQRS\Domains\Tasks\Queries\GetTask\GetTaskQuery;

/**
 * Crea un task in un progetto o in un'area (o una copia per più progetti).
 */
#[Name('create_task')]
#[Description('Create a task in a project (project_id) or an area (area_id), or one copy per project with project_ids (at least 2). Without a project or area use the "Idee e attività" area from list_boards. Optional checklist items.')]
class CreateTask extends TaskWriteTool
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

        $data = $request->validate((new StoreTaskRequest)->rules());
        $created = CommandBus::dispatch(TaskPayload::create($data));
        $first = is_array($created) ? $created[0] : $created;

        return $this->json($this->resolve(new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: $first->id)))));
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
            'project_id' => $schema->integer()->description('Project of the task.'),
            'area_id' => $schema->integer()->description('Area of the task, instead of a project.'),
            'project_ids' => $schema->array()->items($schema->integer())->description('Same task in several projects (one linked copy each).'),
            'title' => $schema->string()->description('Short imperative title, in the user language (Italian by default).')->required(),
            'description' => $schema->string()->nullable(),
            'status' => $schema->string()->enum(['todo', 'in_progress', 'review', 'done', 'released'])->description('Meaning of the target column; the task goes to the board column with this meaning.'),
            'board_column_id' => $schema->integer()->description('Exact column (see list_boards); wins over status.'),
            'priority' => $schema->string()->enum(['low', 'medium', 'high']),
            'type' => $schema->string()->enum(['fix', 'feature'])->description('Default fix.'),
            'checklist' => $schema->array()->items($schema->string())->description('Checklist items, in order.'),
        ];
    }
}
