<?php

namespace App\CQRS\Domains\Notifications\Commands\ConfirmTelegramLink;

use App\Support\Notifications\TelegramClient;
use Illuminate\Validation\ValidationException;
use App\Support\Notifications\NotificationSettings;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che cerca il codice tra i messaggi al bot e collega quella chat.
 */
class ConfirmTelegramLinkCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param ConfirmTelegramLinkCommand $command Dati del comando.
     *
     * @return string Chat collegata.
     */
    public function handle(ConfirmTelegramLinkCommand $command): string
    {
        $telegram = app(TelegramClient::class);
        $settings = NotificationSettings::get();
        $code = NotificationSettings::activeLinkCode();

        // Con il webhook attivo il codice viene riconosciuto appena arriva: la chat è già collegata.
        if ($code === null && $settings['telegram_chat_id'] !== null) {
            return $settings['telegram_chat_id'];
        }

        if (! $telegram->configured()) {
            throw ValidationException::withMessages(['telegram' => trans('notifications.telegram_not_configured')]);
        }

        $chatId = $code ? $telegram->findChatWithCode($code) : null;

        if ($chatId === null) {
            throw ValidationException::withMessages(['telegram' => trans('notifications.telegram_not_found')]);
        }

        NotificationSettings::update(['telegram_chat_id' => $chatId, 'telegram_link_code' => null, 'telegram_link_expires_at' => null]);
        $telegram->send($chatId, trans('notifications.telegram_connected'));

        return $chatId;
    }
}
