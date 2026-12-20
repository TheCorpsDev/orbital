<?php

namespace App\CQRS\Domains\Notifications\Commands\StartTelegramLink;

use Illuminate\Support\Str;
use App\Support\Notifications\NotificationSettings;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che genera il codice da inviare al bot per collegare la chat.
 */
class StartTelegramLinkCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param StartTelegramLinkCommand $command Dati del comando.
     *
     * @return string
     */
    public function handle(StartTelegramLinkCommand $command): string
    {
        $code = 'orbital-' . Str::lower(Str::random(8));
        NotificationSettings::update([
            'telegram_link_code' => $code,
            'telegram_link_expires_at' => now()->addMinutes(NotificationSettings::LINK_CODE_MINUTES)->toIso8601String(),
            'telegram_user_id' => $command->userId,
        ]);

        return $code;
    }
}
