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
use App\Http\Resources\Api\V1\PullRequests\PullRequestResource;
use App\CQRS\Domains\PullRequests\Queries\ListPullRequests\ListPullRequestsQuery;

/**
 * Pull request aperte, con filtri per progetto, Dependabot, tipo di aggiornamento e CI.
 */
#[Name('list_pull_requests')]
#[Description('List open pull requests across the followed repositories. Filter by project, Dependabot only, update type (patch, minor, major), CI status or text.')]
#[IsReadOnly]
class ListPullRequests extends OrbitalTool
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
            'dependabot' => ['sometimes', 'boolean'],
            'update_type' => ['sometimes', 'in:patch,minor,major'],
            'ci_status' => ['sometimes', 'in:success,failure,pending,none'],
            'search' => ['sometimes', 'string', 'max:100'],
            'limit' => ['sometimes', 'integer', 'min:1', 'max:' . Pagination::LIST_MAX],
        ]);

        $prs = QueryBus::dispatch(new ListPullRequestsQuery(
            projectId: isset($data['project_id']) ? (int) $data['project_id'] : null,
            filters: array_intersect_key($data, array_flip(['dependabot', 'update_type', 'ci_status', 'search'])),
            limit: (int) ($data['limit'] ?? 50),
        ));

        return $this->json($this->resolve(PullRequestResource::collection($prs)));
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
            'dependabot' => $schema->boolean()->description('true = only Dependabot updates, false = only the others.'),
            'update_type' => $schema->string()->enum(['patch', 'minor', 'major'])->description('Dependabot update type.'),
            'ci_status' => $schema->string()->enum(['success', 'failure', 'pending', 'none']),
            'search' => $schema->string()->description('Text in the title or dependency name.'),
            'limit' => $schema->integer()->min(1)->max(Pagination::LIST_MAX)->default(50),
        ];
    }
}
