<?php

namespace App\Mcp\Tools;

use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Illuminate\JsonSchema\Types\Type;
use Laravel\Mcp\Server\Attributes\Name;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use Laravel\Mcp\Server\Attributes\Description;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use App\Http\Resources\Api\V1\Tasks\TaskResource;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use App\CQRS\Domains\Tasks\Queries\GetTask\GetTaskQuery;

/**
 * Dettaglio di un task con checklist e attività.
 */
#[Name('get_task')]
#[Description('Get one task with its description, checklist items (with ids), linked PR or issue, and activity history.')]
#[IsReadOnly]
class GetTask extends OrbitalTool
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
        $data = $request->validate(['task_id' => ['required', 'integer', 'exists:tasks,id']]);

        return $this->json($this->resolve(new TaskResource(QueryBus::dispatch(new GetTaskQuery(taskId: (int) $data['task_id'])))));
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
        ];
    }
}
