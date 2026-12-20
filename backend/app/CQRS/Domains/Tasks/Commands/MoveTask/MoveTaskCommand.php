<?php

namespace App\CQRS\Domains\Tasks\Commands\MoveTask;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando del trascinamento in Kanban: colonna e posizione di arrivo.
 */
#[BroadcastsChanges(RealtimeTopic::Tasks)]
#[CommandHandler(MoveTaskCommandHandler::class)]
#[CommandValidator(MoveTaskCommandValidator::class)]
readonly class MoveTaskCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $taskId Task spostato.
     * @param int $boardColumnId Colonna di arrivo (di qualunque board: si usa quella con lo stesso significato nella board del task).
     * @param int $position Indice nella colonna (0 = in cima), usato se non ci sono vicini.
     * @param int|null $beforeId Task sopra il quale va messo (quello che si vede sotto il punto di rilascio).
     * @param int|null $afterId Task sotto il quale va messo, se non c'è il precedente.
     */
    public function __construct(
        public int $taskId,
        public int $boardColumnId,
        public int $position,
        public ?int $beforeId = null,
        public ?int $afterId = null,
    ) {}
}
