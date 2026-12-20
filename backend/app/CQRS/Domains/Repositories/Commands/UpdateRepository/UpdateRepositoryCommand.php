<?php

namespace App\CQRS\Domains\Repositories\Commands\UpdateRepository;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che cambia lo stato "seguito" di un repository, il progetto a cui appartiene e il suo ruolo.
 * Gli insiemi indicati vanno al suo progetto (gli insiemi sono dei progetti).
 */
#[CommandHandler(UpdateRepositoryCommandHandler::class)]
readonly class UpdateRepositoryCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $repositoryId Repository da aggiornare.
     * @param bool|null $isFollowed Nuovo stato "seguito", null per non cambiarlo.
     * @param list<int>|null $groupIds Insiemi del suo progetto, null per non cambiarli.
     * @param int|null $projectId Progetto in cui spostarlo, null per lasciarlo dov'è.
     * @param bool $ownProject Spostarlo in un progetto nuovo tutto suo.
     * @param int|null $roleId Ruolo nel progetto.
     */
    public function __construct(
        public int $repositoryId,
        public ?bool $isFollowed = null,
        public ?array $groupIds = null,
        public ?int $projectId = null,
        public bool $ownProject = false,
        public ?int $roleId = null,
    ) {}
}
