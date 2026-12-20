<?php

namespace App\CQRS\Domains\Boards\Commands\CreateColumn;

use App\Enums\GroupColor;
use App\Enums\TaskStatus;
use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che aggiunge una colonna in fondo alla board generale o di un progetto personalizzato.
 */
#[BroadcastsChanges(RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(CreateColumnCommandHandler::class)]
#[CommandValidator(CreateColumnCommandValidator::class)]
readonly class CreateColumnCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int|null $projectId Progetto, null per la board generale.
     * @param string $name Nome della colonna.
     * @param TaskStatus $category Significato della colonna.
     * @param GroupColor|null $color Colore; null per quello del significato.
     * @param int|null $areaId Area (colonne proprie dell'area); null se progetto o generale.
     */
    public function __construct(
        public ?int $projectId,
        public string $name,
        public TaskStatus $category,
        public ?GroupColor $color = null,
        public ?int $areaId = null,
    ) {}
}
