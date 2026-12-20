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
use App\CQRS\Domains\Projects\Queries\GetOverview\GetOverviewQuery;

/**
 * Elenco dei progetti con CI, PR, Dependabot e issue (come la Panoramica).
 */
#[Name('list_projects')]
#[Description('List the Orbital projects (each groups one or more GitHub repositories with a role such as code or deploy) with CI status, open PRs, Dependabot updates ready to merge, major updates, open issues and tags. Use the returned ids with the other tools.')]
#[IsReadOnly]
class ListProjects extends OrbitalTool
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
        $overview = QueryBus::dispatch(new GetOverviewQuery);

        return $this->json([
            'kpis' => $overview['kpis'],
            'projects' => array_map(fn (array $p) => [
                'id' => $p['id'],
                'name' => $p['name'],
                'repositories' => $p['repositories'],
                'tags' => array_column($p['groups'], 'name'),
                'ci' => $p['ci'],
                'open_prs' => $p['open_prs'],
                'dependabot_prs' => $p['dependabot_prs'],
                'ready_prs' => $p['ready_prs'],
                'major_prs' => $p['major_prs'],
                'open_issues' => $p['open_issues'],
                'updated_at' => $p['updated_at'],
            ], $overview['projects']),
        ]);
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

        ];
    }
}
