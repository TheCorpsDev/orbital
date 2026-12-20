<?php

namespace App\Mcp\Tools;

use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Illuminate\JsonSchema\Types\Type;
use Laravel\Mcp\Server\Attributes\Name;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use Laravel\Mcp\Server\Attributes\Description;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use App\CQRS\Domains\Tasks\Commands\DeleteTask\DeleteTaskCommand;

/**
 * Elimina un task con checklist e allegati.
 */
#[Name('delete_task')]
#[Description('Delete a task with its checklist and attachments. This cannot be undone: ask the user first.')]
#[IsDestructive]
class DeleteTask extends TaskWriteTool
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

        $data = $request->validate(['task_id' => ['required', 'integer', 'exists:tasks,id']]);
        CommandBus::dispatch(new DeleteTaskCommand(taskId: (int) $data['task_id']));

        return Response::text(trans('tasks.deleted'));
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
