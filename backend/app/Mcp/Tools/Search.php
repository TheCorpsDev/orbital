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
use App\CQRS\Domains\Search\Queries\Search\SearchQuery;

/**
 * Ricerca veloce in progetti, PR, task, esecuzioni e issue.
 */
#[Name('search')]
#[Description('Search Orbital by text: projects, open pull requests, tasks, workflow runs and issues (a few results per group).')]
#[IsReadOnly]
class Search extends OrbitalTool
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
        $data = $request->validate(['query' => ['required', 'string', 'min:2', 'max:100']]);

        return $this->json(QueryBus::dispatch(new SearchQuery(term: trim((string) $data['query']))));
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
            'query' => $schema->string()->min(2)->required(),
        ];
    }
}
