<?php

namespace App\Support\Notifications;

use Throwable;
use App\Models\User;
use App\Mail\AlertMail;
use App\Models\Repository;
use App\Support\BusinessRules;
use App\Enums\NotificationEvent;
use App\Models\InboxNotification;
use App\Enums\NotificationChannel;
use Illuminate\Support\Facades\Mail;

/**
 * Punto unico degli avvisi: crea la notifica in app e la inoltra ai canali scelti
 * nella matrice, rispettando ore di silenzio e avvisi Telegram del progetto.
 */
class Notifier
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
     * Invia un avviso.
     *
     * @param NotificationEvent $event Evento.
     * @param string $title Testo della notifica.
     * @param Repository|null $repository Progetto coinvolto.
     * @param string|null $url Rotta del frontend da aprire.
     * @param list<array{title: string, url: string|null, meta?: string|null, project?: string}> $items Dettaglio per email e Telegram (es. le PR pronte); vuoto = solo l'avviso.
     *
     * @return InboxNotification
     */
    public function notify(NotificationEvent $event, string $title, ?Repository $repository = null, ?string $url = null, array $items = []): InboxNotification
    {
        $settings = NotificationSettings::get();
        $wanted = $settings['matrix'][$event->value] ?? ['telegram' => false, 'push' => false, 'email' => false];
        $quiet = NotificationSettings::isQuiet();
        $sent = [];

        $telegramAllowed = $repository === null || $repository->telegram_alerts;
        if ($wanted['telegram'] && $telegramAllowed && $settings['telegram_chat_id'] !== null) {
            $text = '<b>' . e($title) . '</b>' . ($repository ? "\n" . e($repository->name) : '') . $this->telegramItems($items) . ($url ? "\n" . $this->link($url) : '');
            if ($this->telegram->send((string) $settings['telegram_chat_id'], $text, $quiet)) {
                $sent[] = NotificationChannel::Telegram->value;
            }
        }

        if ($wanted['push'] && $this->push->send($title, $repository->name ?? 'Orbital', $url, $quiet) > 0) {
            $sent[] = NotificationChannel::Push->value;
        }

        if ($wanted['email'] && $this->email($this->mail($event, $title, $repository, $url, $items))) {
            $sent[] = NotificationChannel::Email->value;
        }

        return InboxNotification::create([
            'type' => $event->type(),
            'event' => $event,
            'title' => $title,
            'repository_id' => $repository?->id,
            'url' => $url,
            'channels' => $sent,
        ]);
    }

    /**
     * Email di un avviso: tipo, frase che lo spiega, voci con il progetto e bottone verso Orbital.
     *
     * @param NotificationEvent $event Evento.
     * @param string $title Testo della notifica.
     * @param Repository|null $repository Progetto coinvolto.
     * @param string|null $url Rotta del frontend da aprire.
     * @param list<array{title: string, url: string|null, meta?: string|null}> $items Dettaglio; vuoto = solo l'avviso.
     *
     * @return AlertMail
     */
    private function mail(NotificationEvent $event, string $title, ?Repository $repository, ?string $url, array $items): AlertMail
    {
        return new AlertMail(
            heading: $title,
            items: $items !== [] ? $items : [['title' => $title, 'url' => $url, 'meta' => $repository?->name]],
            intro: trans('notifications.email.intro.' . $event->value),
            eyebrow: trans('notifications.email.event.' . $event->value),
            actionUrl: $url,
        );
    }

    /**
     * Invia un'email al destinatario configurato.
     *
     * @param AlertMail $mail Email da inviare.
     *
     * @return bool
     */
    public function email(AlertMail $mail): bool
    {
        $to = config('orbital.mail.to') ?: User::query()->whereNotNull('email')->value('email');

        if (! $to) {
            return false;
        }

        try {
            Mail::to($to)->send($mail);

            return true;
        } catch (Throwable $e) {
            report($e);

            return false;
        }
    }

    /**
     * Voci di un avviso cumulativo su Telegram: progetto, titolo e link di ciascuna, fino a un massimo
     * (un messaggio ha un limite di lunghezza).
     *
     * @param list<array{title: string, url: string|null, meta?: string|null, project?: string}> $items Voci.
     *
     * @return string Testo HTML da aggiungere al messaggio; vuoto senza voci.
     */
    private function telegramItems(array $items): string
    {
        if ($items === []) {
            return '';
        }

        $text = '';
        foreach (array_slice($items, 0, BusinessRules::TELEGRAM_MAX_ITEMS) as $item) {
            $text .= "\n\n" . (isset($item['project']) ? '<b>' . e($item['project']) . '</b>' . "\n" : '')
                . e($item['title']) . ($item['url'] ? "\n" . $this->link($item['url']) : '');
        }

        $hidden = count($items) - BusinessRules::TELEGRAM_MAX_ITEMS;

        return $text . ($hidden > 0 ? "\n\n" . e(trans_choice('notifications.email.more', $hidden, ['count' => $hidden])) : '') . "\n";
    }

    /**
     * Link assoluto al frontend.
     *
     * @param string $url Rotta del frontend.
     *
     * @return string
     */
    private function link(string $url): string
    {
        return rtrim((string) config('app.frontend_url'), '/') . $url;
    }
}
