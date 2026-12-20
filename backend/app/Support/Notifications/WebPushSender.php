<?php

namespace App\Support\Notifications;

use Throwable;
use Minishlink\WebPush\WebPush;
use App\Models\PushSubscription;
use Minishlink\WebPush\Subscription;

/**
 * Invia notifiche push ai dispositivi iscritti e rimuove le iscrizioni scadute.
 */
class WebPushSender
{
    /**
     * Le chiavi VAPID sono configurate?
     *
     * @return bool
     */
    public function configured(): bool
    {
        return (string) config('orbital.push.public_key') !== '' && (string) config('orbital.push.private_key') !== '';
    }

    /**
     * Invia la notifica a tutti i dispositivi.
     *
     * @param string $title Titolo.
     * @param string $body Testo.
     * @param string|null $url Pagina da aprire al tocco.
     * @param bool $silent Senza suono né vibrazione.
     *
     * @return int Dispositivi raggiunti.
     */
    public function send(string $title, string $body, ?string $url, bool $silent = false): int
    {
        $subscriptions = PushSubscription::all();

        if (! $this->configured() || $subscriptions->isEmpty()) {
            return 0;
        }

        try {
            $push = new WebPush(['VAPID' => [
                'subject' => (string) config('orbital.push.subject'),
                'publicKey' => (string) config('orbital.push.public_key'),
                'privateKey' => (string) config('orbital.push.private_key'),
            ]]);

            $payload = (string) json_encode(['title' => $title, 'body' => $body, 'url' => $url, 'silent' => $silent]);

            foreach ($subscriptions as $subscription) {
                $push->queueNotification(Subscription::create([
                    'endpoint' => $subscription->endpoint,
                    'publicKey' => $subscription->public_key,
                    'authToken' => $subscription->auth_token,
                ]), $payload);
            }

            $sent = 0;
            foreach ($push->flush() as $report) {
                if ($report->isSuccess()) {
                    $sent++;
                } elseif ($report->isSubscriptionExpired()) {
                    PushSubscription::query()->where('endpoint_hash', hash('sha256', $report->getEndpoint()))->delete();
                }
            }

            return $sent;
        } catch (Throwable $e) {
            report($e);

            return 0;
        }
    }
}
