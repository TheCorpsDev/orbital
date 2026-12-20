<?php

namespace App\CQRS\Domains\AI\Commands\CompleteTaskDraft;

use App\Models\Task;
use App\Models\TaskDraft;
use App\Enums\TaskDraftStatus;
use App\Support\AI\TelegramAssistant;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Collega la bozza al task e sostituisce il riepilogo su Telegram con "Task creato".
 */
class CompleteTaskDraftCommandHandler implements CommandHandlerInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param TelegramAssistant $assistant Assistente del bot.
     */
    public function __construct(
        private TelegramAssistant $assistant,
    ) {}

    /**
     * Esegue il comando.
     *
     * @param CompleteTaskDraftCommand $command Bozza e task.
     *
     * @return void
     */
    public function handle(CompleteTaskDraftCommand $command): void
    {
        $draft = TaskDraft::query()->where('user_id', $command->userId)->where('status', TaskDraftStatus::Pending)->findOrFail($command->draftId);
        $task = Task::findOrFail($command->taskId);

        $draft->update(['status' => TaskDraftStatus::Created, 'task_id' => $task->id]);
        $this->assistant->announceCreated($draft);
    }
}
