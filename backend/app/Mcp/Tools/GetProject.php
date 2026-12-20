<?php

namespace App\Mcp\Tools;

use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Illuminate\JsonSchema\Types\Type;
use Laravel\Mcp\Server\Attributes\Name;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use Laravel\Mcp\Server\Attributes\Description;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use App\Http\Resources\Api\V1\Projects\ProjectResource;
use App\CQRS\Domains\Projects\Queries\GetProject\GetProjectQuery;

/**
 * Dettaglio di un progetto: repository, CI, Dependabot, task, esecuzioni e statistiche.
 */
#[Name('get_project')]
#[Description('Get one project in detail: its repositories and roles, CI status, Dependabot updates grouped (ready, major, pending, failing), recent workflow runs, open tasks and statistics.')]
#[IsReadOnly]
class GetProject extends OrbitalTool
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
        $data = $request->validate(['project_id' => ['required', 'integer', 'exists:projects,id']]);

        return $this->json($this->resolve(new ProjectResource(QueryBus::dispatch(new GetProjectQuery(projectId: (int) $data['project_id'])))));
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
            'project_id' => $schema->integer()->description('Project id from list_projects.')->required(),
        ];
    }
}
