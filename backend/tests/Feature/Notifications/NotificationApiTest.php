<?php

use App\Models\User;
use Laravel\Sanctum\Sanctum;
use App\Enums\NotificationEvent;
use App\Models\PushSubscription;
use App\Models\InboxNotification;
use Illuminate\Support\Facades\Http;
use App\Support\Notifications\NotificationSettings;

beforeEach(function () {
    Sanctum::actingAs(User::factory()->create());
    $this->withHeader('Accept-Language', 'it');
});

/**
 * Crea una notifica di prova.
 *
 * @param string $type Tipo.
 * @param bool $read Già letta.
 *
 * @return InboxNotification
 */
function inbox(string $type = 'ci', bool $read = false): InboxNotification
{
    return InboxNotification::create([
        'type' => $type, 'event' => NotificationEvent::CiFailedMain, 'title' => 'tests.yml fallita su main',
        'read_at' => $read ? now() : null,
    ]);
}

it('elenca le notifiche con filtro e conteggio delle non lette', function () {
    inbox('ci');
    inbox('dep', read: true);

    $this->getJson('/api/v1/notifications')->assertOk()->assertJsonCount(2, 'data.items')->assertJsonPath('data.unread', 1);
    $this->getJson('/api/v1/notifications?filter=unread')->assertJsonCount(1, 'data.items');
    $this->getJson('/api/v1/notifications?filter=dep')->assertJsonCount(1, 'data.items');
});

it('segna come lette una o tutte le notifiche', function () {
    $a = inbox();
    inbox();

    $this->postJson('/api/v1/notifications/read', ['ids' => [$a->id]])->assertJsonPath('data.count', 1);
    $this->postJson('/api/v1/notifications/read')->assertJsonPath('data.count', 1);
    expect(InboxNotification::whereNull('read_at')->count())->toBe(0);
});

it('salva la matrice ignorando eventi sconosciuti', function () {
    $this->patchJson('/api/v1/notifications/settings', [
        'matrix' => ['ci_failed_pr' => ['telegram' => true], 'inventato' => ['email' => true]],
        'quiet_from' => '23:00',
        'digest' => 'weekly',
    ])->assertOk()
        ->assertJsonPath('data.matrix.ci_failed_pr.telegram', true)
        ->assertJsonPath('data.matrix.ci_failed_pr.push', true)
        ->assertJsonMissingPath('data.matrix.inventato')
        ->assertJsonPath('data.quiet_from', '23:00')
        ->assertJsonPath('data.digest', 'weekly');
});

it('valida orari e riepilogo', function () {
    $this->patchJson('/api/v1/notifications/settings', ['quiet_from' => '25:00', 'digest' => 'ogni ora'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['quiet_from', 'digest']);
});

it('collega Telegram trovando il codice tra i messaggi al bot', function () {
    config(['orbital.telegram.bot_token' => 'bot-test']);
    $this->postJson('/api/v1/notifications/telegram/start')->assertOk();
    $code = NotificationSettings::get()['telegram_link_code'];

    Http::fake([
        'api.telegram.org/botbot-test/getUpdates' => Http::response(['ok' => true, 'result' => [['message' => ['text' => $code, 'chat' => ['id' => 987]]]]]),
        'api.telegram.org/*' => Http::response(['ok' => true, 'result' => ['username' => 'orbital_bot']]),
    ]);

    $this->postJson('/api/v1/notifications/telegram/confirm')
        ->assertOk()
        ->assertJsonPath('data.telegram.connected', true)
        ->assertJsonPath('data.telegram.chat_id', '987');

    $this->deleteJson('/api/v1/notifications/telegram')->assertJsonPath('data.telegram.connected', false);
});

it('offre il link diretto al bot con il codice dentro e lo toglie quando scade', function () {
    config(['orbital.telegram.bot_token' => 'bot-test']);
    Http::fake(['api.telegram.org/*' => Http::response(['ok' => true, 'result' => ['username' => 'orbital_bot']])]);

    $this->postJson('/api/v1/notifications/telegram/start')->assertOk();
    $code = NotificationSettings::get()['telegram_link_code'];

    $this->getJson('/api/v1/notifications/settings')
        ->assertJsonPath('data.telegram.link_code', $code)
        ->assertJsonPath('data.telegram.deep_link', "https://t.me/orbital_bot?start={$code}");

    $this->travel(NotificationSettings::LINK_CODE_MINUTES + 1)->minutes();

    $this->getJson('/api/v1/notifications/settings')
        ->assertJsonPath('data.telegram.link_code', null)
        ->assertJsonPath('data.telegram.deep_link', null);
});

it('spiega se il codice Telegram non è ancora arrivato', function () {
    config(['orbital.telegram.bot_token' => 'bot-test']);
    Http::fake(['api.telegram.org/*' => Http::response(['ok' => true, 'result' => []])]);

    $this->postJson('/api/v1/notifications/telegram/start');
    $this->postJson('/api/v1/notifications/telegram/confirm')->assertUnprocessable()->assertJsonValidationErrors('telegram');
});

it('rifiuta la prova di un canale non configurato', function () {
    $this->postJson('/api/v1/notifications/test', ['channel' => 'push'])->assertUnprocessable();
});

it('silenzia fino a domattina e riattiva', function () {
    $this->postJson('/api/v1/notifications/mute', ['for' => 'morning'])->assertOk()->assertJsonPath('data.quiet_now', true);
    $this->postJson('/api/v1/notifications/mute', ['for' => 'off'])->assertOk()->assertJsonPath('data.muted_until', null);
});

it('registra e rimuove l\'iscrizione push del dispositivo', function () {
    $sub = ['endpoint' => 'https://push.example.com/abc', 'keys' => ['p256dh' => 'chiave', 'auth' => 'segreto'], 'device' => 'iPhone'];

    $this->postJson('/api/v1/notifications/push', $sub)->assertCreated();
    $this->postJson('/api/v1/notifications/push', $sub)->assertCreated();
    expect(PushSubscription::count())->toBe(1);

    $this->deleteJson('/api/v1/notifications/push', ['endpoint' => $sub['endpoint']])->assertOk();
    expect(PushSubscription::count())->toBe(0);
});
