<?php

namespace App\CQRS\Domains\Projects\Commands\RemoveProjectLogo;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che toglie il logo di un progetto (torna la tessera con l'iniziale).
 */
#[BroadcastsChanges(RealtimeTopic::Projects, RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(RemoveProjectLogoCommandHandler::class)]
readonly class RemoveProjectLogoCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $projectId Progetto.
     */
    public function __construct(
        public int $projectId,
    ) {}
}
