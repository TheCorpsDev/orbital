<?php

namespace App\CQRS\Domains\Projects\Commands\SetProjectLogo;

use App\Enums\RealtimeTopic;
use Illuminate\Http\UploadedFile;
use App\CQRS\Contracts\Attributes\Sensitive;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che imposta (o sostituisce) il logo di un progetto.
 */
#[BroadcastsChanges(RealtimeTopic::Projects, RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(SetProjectLogoCommandHandler::class)]
readonly class SetProjectLogoCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $projectId Progetto.
     * @param UploadedFile $file Immagine caricata (esclusa dal log).
     */
    public function __construct(
        public int $projectId,
        #[Sensitive] public UploadedFile $file,
    ) {}
}
