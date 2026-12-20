<?php

namespace App\Mcp\Tools;

use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use App\Support\Pagination;
use Illuminate\JsonSchema\Types\Type;
use Laravel\Mcp\Server\Attributes\Name;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use Laravel\Mcp\Server\Attributes\Description;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use App\Http\Resources\Api\V1\Actions\WorkflowRunResource;
use App\CQRS\Domains\Actions\Queries\ListWorkflowRuns\ListWorkflowRunsQuery;

/**
 * Esecuzioni di GitHub Actions, con filtri per progetto, esito, workflow e branch.
 */
#[Name('list_workflow_runs')]
#[Description('List recent GitHub Actions workflow runs. Filter by project, outcome (ok, fail, run = in progress), workflow file name, branch or text.')]
#[IsReadOnly]
class ListWorkflowRuns extends OrbitalTool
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
        $data = $request->validate([
            'project_id' => ['sometimes', 'integer'],
            'outcome' => ['sometimes', 'in:ok,fail,run'],
            'workflow' => ['sometimes', 'string', 'max:255'],
            'branch' => ['sometimes', 'string', 'max:255'],
            'search' => ['sometimes', 'string', 'max:100'],
            'limit' => ['sometimes', 'integer', 'min:1', 'max:' . Pagination::LIST_MAX],
        ]);

        $runs = QueryBus::dispatch(new ListWorkflowRunsQuery(
            projectId: isset($data['project_id']) ? (int) $data['project_id'] : null,
            filters: array_intersect_key($data, array_flip(['outcome', 'workflow', 'branch', 'search'])),
            limit: (int) ($data['limit'] ?? 30),
        ));

        return $this->json($this->resolve(WorkflowRunResource::collection($runs)));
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
            'project_id' => $schema->integer()->description('Only this project.'),
            'outcome' => $schema->string()->enum(['ok', 'fail', 'run'])->description('ok = success, fail = failed, run = in progress.'),
            'workflow' => $schema->string()->description('Workflow file name, e.g. tests.yml.'),
            'branch' => $schema->string(),
            'search' => $schema->string()->description('Text in the run title.'),
            'limit' => $schema->integer()->min(1)->max(Pagination::LIST_MAX)->default(30),
        ];
    }
}
