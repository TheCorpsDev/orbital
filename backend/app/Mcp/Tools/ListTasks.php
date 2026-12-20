<?php

namespace App\Mcp\Tools;

use App\Enums\TaskType;
use Laravel\Mcp\Request;
use App\Enums\TaskStatus;
use Laravel\Mcp\Response;
use App\Enums\TaskPriority;
use App\Support\Pagination;
use Illuminate\Validation\Rule;
use Illuminate\JsonSchema\Types\Type;
use Laravel\Mcp\Server\Attributes\Name;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use Laravel\Mcp\Server\Attributes\Description;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use App\Http\Resources\Api\V1\Tasks\TaskResource;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use App\CQRS\Domains\Tasks\Queries\ListTasks\ListTasksQuery;

/**
 * Task della board con filtri multipli (progetto, area, tag, priorità, tipo, stato, testo).
 */
#[Name('list_tasks')]
#[Description('List board tasks. Each task belongs to a project or to an area (a board without repositories, e.g. "Idee e attività" or "VPS"). Filter by project, area, tag ids, priorities, types, statuses (todo, in_progress, review, done, released) or text.')]
#[IsReadOnly]
class ListTasks extends OrbitalTool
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
            'area_id' => ['sometimes', 'integer'],
            'tag_ids' => ['sometimes', 'array'],
            'tag_ids.*' => ['integer'],
            'priorities' => ['sometimes', 'array'],
            'priorities.*' => [Rule::enum(TaskPriority::class)],
            'types' => ['sometimes', 'array'],
            'types.*' => [Rule::enum(TaskType::class)],
            'statuses' => ['sometimes', 'array'],
            'statuses.*' => [Rule::enum(TaskStatus::class)],
            'search' => ['sometimes', 'string', 'max:100'],
            'limit' => ['sometimes', 'integer', 'min:1', 'max:' . Pagination::LIST_MAX],
        ]);

        $tasks = QueryBus::dispatch(new ListTasksQuery(filters: array_filter([
            'project_id' => isset($data['project_id']) ? (int) $data['project_id'] : null,
            'area_id' => isset($data['area_id']) ? (int) $data['area_id'] : null,
            'group_ids' => array_map('intval', $data['tag_ids'] ?? []),
            'priorities' => $data['priorities'] ?? [],
            'types' => $data['types'] ?? [],
            'statuses' => $data['statuses'] ?? [],
            'search' => $data['search'] ?? null,
            'limit' => (int) ($data['limit'] ?? 50),
        ], fn ($v) => $v !== null && $v !== [])));

        return $this->json($this->resolve(TaskResource::collection($tasks)));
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
            'project_id' => $schema->integer()->description('Only tasks of this project.'),
            'area_id' => $schema->integer()->description('Only tasks of this area (see list_boards).'),
            'tag_ids' => $schema->array()->items($schema->integer())->description('Projects having any of these tags.'),
            'priorities' => $schema->array()->items($schema->string()->enum(['low', 'medium', 'high'])),
            'types' => $schema->array()->items($schema->string()->enum(['fix', 'feature'])),
            'statuses' => $schema->array()->items($schema->string()->enum(['todo', 'in_progress', 'review', 'done', 'released'])),
            'search' => $schema->string()->description('Text in the task title.'),
            'limit' => $schema->integer()->min(1)->max(Pagination::LIST_MAX)->default(50),
        ];
    }
}
