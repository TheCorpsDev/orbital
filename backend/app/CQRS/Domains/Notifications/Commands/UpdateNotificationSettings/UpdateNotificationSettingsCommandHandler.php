<?php

namespace App\CQRS\Domains\Notifications\Commands\UpdateNotificationSettings;

use App\Support\Notifications\NotificationSettings;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che salva matrice degli eventi, ore di silenzio e riepilogo email.
 */
class UpdateNotificationSettingsCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param UpdateNotificationSettingsCommand $command Dati del comando.
     *
     * @return void
     */
    public function handle(UpdateNotificationSettingsCommand $command): void
    {
        $changes = $command->changes;

        if (isset($changes['matrix'])) {
            $changes['matrix'] = array_replace_recursive(NotificationSettings::get()['matrix'], $changes['matrix']);
        }

        NotificationSettings::update($changes);
    }
}
