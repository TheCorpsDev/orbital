<?php

namespace App\CQRS\Domains\Notifications\Queries\GetNotificationSettings;

use App\Models\User;
use App\Models\PushSubscription;
use App\Support\Notifications\WebPushSender;
use App\Support\Notifications\TelegramClient;
use App\Support\Notifications\NotificationSettings;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Unisce le preferenze salvate con lo stato reale di ogni canale.
 */
class GetNotificationSettingsQueryHandler implements QueryHandlerInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param TelegramClient $telegram Bot Telegram.
     * @param WebPushSender $push Notifiche push.
     */
    public function __construct(
        private TelegramClient $telegram,
        private WebPushSender $push,
    ) {}

    /**
     * Esegue la query.
     *
     * @param GetNotificationSettingsQuery $query Query senza parametri.
     *
     * @return array<string, mixed>
     */
    public function handle(GetNotificationSettingsQuery $query): array
    {
        $settings = NotificationSettings::get();
        $code = NotificationSettings::activeLinkCode();
        $username = $this->telegram->configured() ? $this->telegram->username() : null;
        $mailer = (string) config('mail.default');

        return [
            'telegram' => [
                'configured' => $this->telegram->configured(),
                'connected' => $settings['telegram_chat_id'] !== null,
                'chat_id' => $settings['telegram_chat_id'],
                'bot_username' => $username,
                'link_code' => $code,
                // Link che apre il bot con il codice già dentro: basta premere «Avvia».
                'deep_link' => $code !== null && $username !== null ? "https://t.me/{$username}?start={$code}" : null,
                'link_expires_at' => $code !== null ? $settings['telegram_link_expires_at'] : null,
            ],
            'push' => [
                'configured' => $this->push->configured(),
                'public_key' => config('orbital.push.public_key') ?: null,
                'devices' => PushSubscription::query()->pluck('device')->map(fn ($d) => $d ?? '—')->values()->all(),
            ],
            'email' => [
                'configured' => $mailer !== 'log' && $mailer !== 'array',
                'provider' => $mailer,
                'from' => config('mail.from.address'),
                'to' => config('orbital.mail.to') ?: User::query()->whereNotNull('email')->value('email'),
            ],
            'matrix' => $settings['matrix'],
            'quiet_enabled' => $settings['quiet_enabled'],
            'quiet_from' => $settings['quiet_from'],
            'quiet_to' => $settings['quiet_to'],
            'digest' => $settings['digest'],
            'muted_until' => $settings['muted_until'],
            'quiet_now' => NotificationSettings::isQuiet(),
        ];
    }
}
