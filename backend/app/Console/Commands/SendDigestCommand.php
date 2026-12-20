<?php

namespace App\Console\Commands;

use App\Mail\AlertMail;
use Illuminate\Console\Command;
use App\Models\InboxNotification;
use App\Support\Notifications\Notifier;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Attributes\Description;
use App\Support\Notifications\NotificationSettings;

/**
 * Email di riepilogo (giornaliera o il lunedì) con le notifiche del periodo.
 */
#[Signature('orbital:digest')]
#[Description('Invia l\'email di riepilogo se attiva')]
class SendDigestCommand extends Command
{
    /**
     * Esegue il comando.
     *
     * @param Notifier $notifier Servizio degli avvisi.
     *
     * @return int
     */
    public function handle(Notifier $notifier): int
    {
        $digest = NotificationSettings::get()['digest'];
        $weekly = $digest === 'weekly';

        if ($digest === 'never' || ($weekly && ! now()->isMonday())) {
            return self::SUCCESS;
        }

        $items = InboxNotification::query()
            ->with('repository')
            ->where('created_at', '>=', $weekly ? now()->subWeek() : now()->subDay())
            ->latest()
            ->limit(50)
            ->get()
            ->map(fn (InboxNotification $n) => [
                'title' => $n->title,
                'url' => $n->url,
                'meta' => implode(' · ', array_filter([$n->repository?->name, $n->created_at->translatedFormat($weekly ? 'D j M, H:i' : 'H:i')])),
            ])
            ->values()
            ->all();
        $count = count($items);

        $notifier->email(new AlertMail(
            heading: trans($weekly ? 'notifications.digest_weekly' : 'notifications.digest_daily'),
            items: $items !== [] ? $items : [['title' => trans('notifications.digest_empty'), 'url' => null]],
            intro: trans_choice($weekly ? 'notifications.email.intro.digest_weekly' : 'notifications.email.intro.digest_daily', $count, ['count' => $count]),
            eyebrow: trans('notifications.email.event.digest'),
            actionUrl: '/notifiche',
            actionLabel: trans('notifications.email.open_notifications'),
        ));

        return self::SUCCESS;
    }
}
