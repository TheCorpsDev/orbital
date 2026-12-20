<?php

namespace App\CQRS\Domains\Notifications\Commands\DisconnectTelegram;

use App\Support\Notifications\NotificationSettings;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che scollega la chat Telegram.
 */
class DisconnectTelegramCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param DisconnectTelegramCommand $command Dati del comando.
     *
     * @return void
     */
    public function handle(DisconnectTelegramCommand $command): void
    {
        NotificationSettings::update(['telegram_chat_id' => null, 'telegram_link_code' => null, 'telegram_link_expires_at' => null, 'telegram_user_id' => null]);
    }
}
