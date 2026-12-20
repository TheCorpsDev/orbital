<?php

namespace App\CQRS\Domains\Projects\Commands\UpdateProject;

use App\Enums\GroupColor;
use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che cambia nome, descrizione, colore o insiemi di un progetto.
 */
#[BroadcastsChanges(RealtimeTopic::Projects, RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(UpdateProjectCommandHandler::class)]
readonly class UpdateProjectCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $projectId Progetto.
     * @param string|null $name Nuovo nome, null per non cambiarlo.
     * @param bool $changeDescription Se cambiare la descrizione.
     * @param string|null $description Nuova descrizione.
     * @param bool $changeColor Se cambiare il colore.
     * @param GroupColor|null $color Nuovo colore (null = colore del primo insieme).
     * @param list<int>|null $groupIds Nuovi insiemi, null per non cambiarli.
     */
    public function __construct(
        public int $projectId,
        public ?string $name = null,
        public bool $changeDescription = false,
        public ?string $description = null,
        public bool $changeColor = false,
        public ?GroupColor $color = null,
        public ?array $groupIds = null,
    ) {}
}
