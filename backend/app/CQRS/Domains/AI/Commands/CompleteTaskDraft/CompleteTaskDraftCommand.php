<?php

namespace App\CQRS\Domains\AI\Commands\CompleteTaskDraft;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che segna come creata una bozza di Telegram completata nell'app e aggiorna il messaggio del bot.
 */
#[BroadcastsChanges(RealtimeTopic::Tasks)]
#[CommandHandler(CompleteTaskDraftCommandHandler::class)]
readonly class CompleteTaskDraftCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente.
     * @param string $draftId Bozza.
     * @param int $taskId Task creato nell'app.
     */
    public function __construct(
        public int $userId,
        public string $draftId,
        public int $taskId,
    ) {}
}
