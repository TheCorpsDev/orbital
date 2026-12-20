<?php

namespace App\CQRS\Domains\Tasks\Commands\AddTaskAttachment;

use App\Enums\RealtimeTopic;
use Illuminate\Http\UploadedFile;
use App\CQRS\Contracts\Attributes\Sensitive;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che allega un file a un task.
 */
#[BroadcastsChanges(RealtimeTopic::Tasks)]
#[CommandHandler(AddTaskAttachmentCommandHandler::class)]
#[CommandValidator(AddTaskAttachmentCommandValidator::class)]
readonly class AddTaskAttachmentCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $taskId Task.
     * @param UploadedFile $file File caricato (escluso dal log).
     */
    public function __construct(
        public int $taskId,
        #[Sensitive] public UploadedFile $file,
    ) {}
}
