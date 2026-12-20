<?php

namespace App\CQRS\Domains\Tasks\Commands\DeleteTaskAttachment;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che toglie un allegato da un task.
 */
#[BroadcastsChanges(RealtimeTopic::Tasks)]
#[CommandHandler(DeleteTaskAttachmentCommandHandler::class)]
readonly class DeleteTaskAttachmentCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $taskId Task.
     * @param int $attachmentId Allegato da togliere.
     */
    public function __construct(
        public int $taskId,
        public int $attachmentId,
    ) {}
}
