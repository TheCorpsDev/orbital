<?php

namespace App\CQRS\Domains\Notifications\Commands\MuteNotifications;

use Carbon\CarbonImmutable;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che silenzia gli avvisi esterni fino a un istante (null per riattivarli).
 */
#[CommandHandler(MuteNotificationsCommandHandler::class)]
readonly class MuteNotificationsCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param CarbonImmutable|null $until Fine del silenzio.
     */
    public function __construct(
        public ?CarbonImmutable $until,
    ) {}
}
