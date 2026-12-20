<?php

namespace App\CQRS\Domains\Groups\Commands\DeleteGroup;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che elimina un insieme; i progetti restano, perdono solo l'appartenenza.
 */
#[CommandHandler(DeleteGroupCommandHandler::class)]
readonly class DeleteGroupCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $groupId Insieme da eliminare.
     */
    public function __construct(
        public int $groupId,
    ) {}
}
