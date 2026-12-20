<?php

namespace App\Http\Controllers\Api\V1\Notifications;

use App\Traits\ApiResponse;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use App\Support\BusinessRules;
use Illuminate\Http\JsonResponse;
use App\Enums\NotificationChannel;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Requests\Api\V1\Notifications\MuteRequest;
use App\Http\Requests\Api\V1\Notifications\TestChannelRequest;
use App\Http\Resources\Api\V1\Notifications\NotificationResource;
use App\Http\Requests\Api\V1\Notifications\PushSubscriptionRequest;
use App\Http\Requests\Api\V1\Notifications\UpdateNotificationSettingsRequest;
use App\CQRS\Domains\Notifications\Queries\ListNotifications\ListNotificationsQuery;
use App\CQRS\Domains\Notifications\Commands\MuteNotifications\MuteNotificationsCommand;
use App\CQRS\Domains\Notifications\Commands\StartTelegramLink\StartTelegramLinkCommand;
use App\CQRS\Domains\Notifications\Commands\DisconnectTelegram\DisconnectTelegramCommand;
use App\CQRS\Domains\Notifications\Commands\ConfirmTelegramLink\ConfirmTelegramLinkCommand;
use App\CQRS\Domains\Notifications\Commands\SavePushSubscription\SavePushSubscriptionCommand;
use App\CQRS\Domains\Notifications\Commands\SendTestNotification\SendTestNotificationCommand;
use App\CQRS\Domains\Notifications\Commands\MarkNotificationsRead\MarkNotificationsReadCommand;
use App\CQRS\Domains\Notifications\Queries\GetNotificationSettings\GetNotificationSettingsQuery;
use App\CQRS\Domains\Notifications\Commands\DeletePushSubscription\DeletePushSubscriptionCommand;
use App\CQRS\Domains\Notifications\Commands\UpdateNotificationSettings\UpdateNotificationSettingsCommand;

/**
 * Notifiche in app e impostazioni dei canali.
 */
class NotificationController extends Controller
{
    use ApiResponse;

    /**
     * Elenco delle notifiche.
     *
     * @param Request $request Filtro opzionale.
     *
     * @return JsonResponse
     */
    public function index(Request $request): JsonResponse
    {
        $filter = $request->string('filter')->toString();
        $result = QueryBus::dispatch(new ListNotificationsQuery(filter: $filter !== '' ? $filter : null));

        return $this->success(data: [
            'items' => NotificationResource::collection($result['items']),
            'unread' => $result['unread'],
        ]);
    }

    /**
     * Segna come lette tutte le notifiche o quelle indicate.
     *
     * @param Request $request Identificativi opzionali (ids).
     *
     * @return JsonResponse
     */
    public function markRead(Request $request): JsonResponse
    {
        $ids = $request->has('ids') ? array_values(array_map('intval', (array) $request->input('ids'))) : null;
        $count = CommandBus::dispatch(new MarkNotificationsReadCommand(ids: $ids));

        return $this->success(data: ['count' => $count], message: trans('notifications.read'));
    }

    /**
     * Impostazioni delle notifiche.
     *
     * @return JsonResponse
     */
    public function settings(): JsonResponse
    {
        return $this->success(data: QueryBus::dispatch(new GetNotificationSettingsQuery));
    }

    /**
     * Aggiorna le preferenze.
     *
     * @param UpdateNotificationSettingsRequest $request Modifiche.
     *
     * @return JsonResponse
     */
    public function updateSettings(UpdateNotificationSettingsRequest $request): JsonResponse
    {
        CommandBus::dispatch(new UpdateNotificationSettingsCommand(changes: $request->changes()));

        return $this->success(data: QueryBus::dispatch(new GetNotificationSettingsQuery), message: trans('notifications.saved'));
    }

    /**
     * Genera il codice per collegare Telegram.
     *
     * @param Request $request Richiesta (utente che collega la chat).
     *
     * @return JsonResponse
     */
    public function startTelegram(Request $request): JsonResponse
    {
        CommandBus::dispatch(new StartTelegramLinkCommand(userId: (int) $request->user()?->getAuthIdentifier()));

        return $this->success(data: QueryBus::dispatch(new GetNotificationSettingsQuery));
    }

    /**
     * Collega la chat che ha inviato il codice al bot.
     *
     * @return JsonResponse
     */
    public function confirmTelegram(): JsonResponse
    {
        CommandBus::dispatch(new ConfirmTelegramLinkCommand);

        return $this->success(data: QueryBus::dispatch(new GetNotificationSettingsQuery), message: trans('notifications.telegram_connected'));
    }

    /**
     * Scollega Telegram.
     *
     * @return JsonResponse
     */
    public function disconnectTelegram(): JsonResponse
    {
        CommandBus::dispatch(new DisconnectTelegramCommand);

        return $this->success(data: QueryBus::dispatch(new GetNotificationSettingsQuery), message: trans('notifications.telegram_disconnected'));
    }

    /**
     * Invia una notifica di prova.
     *
     * @param TestChannelRequest $request Canale.
     *
     * @return JsonResponse
     */
    public function test(TestChannelRequest $request): JsonResponse
    {
        CommandBus::dispatch(new SendTestNotificationCommand(channel: NotificationChannel::from((string) $request->validated('channel'))));

        return $this->success(message: trans('notifications.test_sent'));
    }

    /**
     * Silenzia gli avvisi esterni per un'ora, fino a domattina o li riattiva.
     *
     * @param MuteRequest $request Durata.
     *
     * @return JsonResponse
     */
    public function mute(MuteRequest $request): JsonResponse
    {
        $until = match ($request->validated('for')) {
            'hour' => CarbonImmutable::now()->addHour(),
            'morning' => CarbonImmutable::tomorrow()->setTimeFromTimeString(BusinessRules::MORNING_TIME),
            default => null,
        };

        CommandBus::dispatch(new MuteNotificationsCommand(until: $until));

        return $this->success(data: QueryBus::dispatch(new GetNotificationSettingsQuery), message: trans('notifications.muted'));
    }

    /**
     * Registra questo dispositivo per le notifiche push.
     *
     * @param PushSubscriptionRequest $request Iscrizione del browser.
     *
     * @return JsonResponse
     */
    public function subscribePush(PushSubscriptionRequest $request): JsonResponse
    {
        CommandBus::dispatch(new SavePushSubscriptionCommand(
            userId: (int) $request->user()?->getAuthIdentifier(),
            endpoint: (string) $request->validated('endpoint'),
            publicKey: (string) $request->validated('keys.p256dh'),
            authToken: (string) $request->validated('keys.auth'),
            device: $request->validated('device'),
        ));

        return $this->created(message: trans('notifications.push_saved'));
    }

    /**
     * Rimuove l'iscrizione push di questo dispositivo.
     *
     * @param PushSubscriptionRequest $request Endpoint del browser.
     *
     * @return JsonResponse
     */
    public function unsubscribePush(PushSubscriptionRequest $request): JsonResponse
    {
        CommandBus::dispatch(new DeletePushSubscriptionCommand(endpoint: (string) $request->validated('endpoint')));

        return $this->success(message: trans('notifications.push_removed'));
    }
}
