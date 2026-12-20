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
use App\Http\Resources\Api\V1\Issues\IssueResource;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use App\CQRS\Domains\Issues\Queries\ListIssues\ListIssuesQuery;

/**
 * Issue aperte su GitHub, con filtri per progetto, etichetta e testo.
 */
#[Name('list_issues')]
#[Description('List open GitHub issues of the followed repositories. Filter by project, label or text.')]
#[IsReadOnly]
class ListIssues extends OrbitalTool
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
            'label' => ['sometimes', 'string', 'max:100'],
            'search' => ['sometimes', 'string', 'max:100'],
            'limit' => ['sometimes', 'integer', 'min:1', 'max:' . Pagination::LIST_MAX],
        ]);

        $issues = QueryBus::dispatch(new ListIssuesQuery(
            projectId: isset($data['project_id']) ? (int) $data['project_id'] : null,
            filters: array_intersect_key($data, array_flip(['label', 'search'])),
            limit: (int) ($data['limit'] ?? 50),
        ));

        return $this->json($this->resolve(IssueResource::collection($issues)));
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
            'label' => $schema->string(),
            'search' => $schema->string()->description('Text in the issue title.'),
            'limit' => $schema->integer()->min(1)->max(Pagination::LIST_MAX)->default(50),
        ];
    }
}
