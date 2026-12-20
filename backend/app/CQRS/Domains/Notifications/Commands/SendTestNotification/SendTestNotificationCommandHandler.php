<?php

namespace App\CQRS\Domains\Notifications\Commands\SendTestNotification;

use App\Mail\AlertMail;
use App\Enums\NotificationChannel;
use App\Support\Notifications\Notifier;
use App\Support\Notifications\WebPushSender;
use App\Support\Notifications\TelegramClient;
use Illuminate\Validation\ValidationException;
use App\Support\Notifications\NotificationSettings;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che invia una notifica di prova su un canale.
 */
class SendTestNotificationCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param SendTestNotificationCommand $command Dati del comando.
     *
     * @return void
     */
    public function handle(SendTestNotificationCommand $command): void
    {
        $title = trans('notifications.test');
        $chatId = NotificationSettings::get()['telegram_chat_id'];

        $sent = match ($command->channel) {
            NotificationChannel::Telegram => $chatId !== null && app(TelegramClient::class)->send((string) $chatId, '<b>' . e($title) . '</b>'),
            NotificationChannel::Push => app(WebPushSender::class)->send($title, 'Orbital', '/notifiche') > 0,
            NotificationChannel::Email => app(Notifier::class)->email(new AlertMail(
                heading: $title,
                items: [],
                intro: trans('notifications.email.intro.test'),
                eyebrow: trans('notifications.email.event.test'),
                actionUrl: '/notifiche',
                actionLabel: trans('notifications.email.open_notifications'),
            )),
        };

        if (! $sent) {
            throw ValidationException::withMessages(['channel' => trans('notifications.channel_not_ready')]);
        }
    }
}
