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
use App\CQRS\Domains\Boards\Queries\GetBoards\GetBoardsQuery;

/**
 * Board e colonne: colonne di base, progetti con colonne proprie e aree.
 */
#[Name('list_boards')]
#[Description('List the boards and their columns: the base columns used by every project without its own columns, the projects (with own columns when customised) and the areas (boards without repositories). Use column ids with create_task or update_task.')]
#[IsReadOnly]
class ListBoards extends OrbitalTool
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
        return $this->json(QueryBus::dispatch(new GetBoardsQuery));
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
