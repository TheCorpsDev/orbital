<?php

namespace App\CQRS\Domains\Notifications\Commands\MuteNotifications;

use App\Support\Notifications\NotificationSettings;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che silenzia gli avvisi esterni fino a un istante (null per riattivarli).
 */
class MuteNotificationsCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param MuteNotificationsCommand $command Dati del comando.
     *
     * @return void
     */
    public function handle(MuteNotificationsCommand $command): void
    {
        NotificationSettings::update(['muted_until' => $command->until?->toIso8601String()]);
    }
}
