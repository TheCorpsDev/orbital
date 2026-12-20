<?php

use App\Models\User;
use App\Models\Repository;
use App\Enums\UptimeStatus;
use Laravel\Sanctum\Sanctum;
use App\Models\UptimeMonitor;
use App\Enums\UptimeKumaError;
use App\Models\UptimeHeartbeat;
use App\Events\WorkspaceChanged;
use App\Models\InboxNotification;
use Illuminate\Support\Facades\DB;
use App\Models\UptimeKumaConnection;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Event;

const CHECK_URL = 'https://uptime.example.com';

/**
 * Testo di /metrics con i monitor indicati (nome => stato).
 *
 * @param array<string, int> $monitors Monitor.
 *
 * @return string
 */
function metricsFor(array $monitors): string
{
    return implode("\n", array_map(
        fn (string $name, int $status): string => 'monitor_status{monitor_name="' . $name . '",monitor_type="http",monitor_url="https://' . strtolower($name) . '.example.com",monitor_hostname="null",monitor_port="null"} ' . $status,
        array_keys($monitors),
        $monitors,
    )) . "\n";
}

beforeEach(function () {
    UptimeKumaConnection::current()->update(['url' => CHECK_URL, 'api_key' => 'uk1_chiave', 'key_last4' => 'iave', 'interval_minutes' => 5]);
    $this->project = Repository::factory()->create(['is_followed' => true, 'name' => 'orbital'])->project;
});

it('non legge nulla se Uptime Kuma non è collegato', function () {
    UptimeKumaConnection::current()->update(['api_key' => null]);
    Http::fake();

    $this->artisan('orbital:uptime')->assertSuccessful();

    Http::assertNothingSent();
});

it('rispetta l\'intervallo scelto, salvo la lettura forzata', function () {
    Http::fake([CHECK_URL . '/metrics' => Http::response(metricsFor(['Orbital' => 1]))]);

    $this->artisan('orbital:uptime')->assertSuccessful();
    $this->artisan('orbital:uptime')->assertSuccessful();
    Http::assertSentCount(1);

    $this->travel(5)->minutes();
    $this->artisan('orbital:uptime')->assertSuccessful();
    Http::assertSentCount(2);

    $this->artisan('orbital:uptime', ['--force' => true])->assertSuccessful();
    Http::assertSentCount(3);
    expect(UptimeHeartbeat::count())->toBe(3);
});

it('avvisa quando un servizio collegato va giù e quando torna su, una volta sola', function () {
    Event::fake([WorkspaceChanged::class]);
    $monitor = UptimeMonitor::query()->create(['name' => 'Orbital', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now(), 'project_id' => $this->project->id]);
    Http::fakeSequence(CHECK_URL . '/*')
        ->push(metricsFor(['Orbital' => 0]))
        ->push(metricsFor(['Orbital' => 0]))
        ->push(metricsFor(['Orbital' => 1]));

    $this->artisan('orbital:uptime', ['--force' => true]);
    $this->artisan('orbital:uptime', ['--force' => true]);

    $notifications = InboxNotification::query()->get();
    expect($notifications)->toHaveCount(1)
        ->and($notifications[0]->title)->toBe('Servizio giù: Orbital')
        ->and($notifications[0]->type)->toBe('service')
        ->and($notifications[0]->url)->toBe('/progetti/' . $this->project->id)
        ->and($monitor->fresh()->status)->toBe(UptimeStatus::Down)
        ->and($monitor->fresh()->status_changed_at)->not->toBeNull();
    Event::assertDispatchedTimes(WorkspaceChanged::class, 1);

    $this->artisan('orbital:uptime', ['--force' => true]);

    expect(InboxNotification::query()->latest('id')->first()->title)->toBe('Di nuovo online: Orbital')
        ->and(InboxNotification::count())->toBe(2);

    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/v1/notifications?filter=service')->assertOk()->assertJsonCount(2, 'data.items');
    $this->getJson('/api/v1/notifications?filter=ci')->assertOk()->assertJsonCount(0, 'data.items');
});

it('non avvisa per monitor senza progetto, in attesa o in manutenzione', function () {
    UptimeMonitor::query()->create(['name' => 'Libero', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now()]);
    UptimeMonitor::query()->create(['name' => 'Orbital', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now(), 'project_id' => $this->project->id]);
    Http::fake([CHECK_URL . '/*' => Http::response(metricsFor(['Libero' => 0, 'Orbital' => 2]))]);

    $this->artisan('orbital:uptime', ['--force' => true]);

    expect(InboxNotification::count())->toBe(0);
});

it('crea i monitor nuovi, elimina quelli spariti senza progetto e segnala quelli collegati', function () {
    $linked = UptimeMonitor::query()->create(['name' => 'In pausa', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now(), 'project_id' => $this->project->id]);
    $free = UptimeMonitor::query()->create(['name' => 'Eliminato', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now()]);
    Http::fakeSequence(CHECK_URL . '/*')
        ->push(metricsFor(['Nuovo' => 1]))
        ->push(metricsFor(['Nuovo' => 1, 'In pausa' => 1]));

    $this->artisan('orbital:uptime', ['--force' => true]);

    expect(UptimeMonitor::find($free->id))->toBeNull()
        ->and($linked->fresh()->seen_at)->toBeNull()
        ->and(UptimeMonitor::query()->where('name', 'Nuovo')->value('url'))->toBe('https://nuovo.example.com');

    $this->artisan('orbital:uptime', ['--force' => true]);

    expect($linked->fresh()->seen_at)->not->toBeNull()
        ->and(UptimeMonitor::count())->toBe(2);
});

it('riconosce un monitor rinominato grazie a monitor_id', function () {
    $monitor = UptimeMonitor::query()->create(['kuma_id' => 7, 'name' => 'Vecchio nome', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now(), 'project_id' => $this->project->id]);
    Http::fake([CHECK_URL . '/*' => Http::response('monitor_status{monitor_id="7",monitor_name="Nuovo nome",monitor_type="http",monitor_url="null",monitor_hostname="null",monitor_port="null"} 1')]);

    $this->artisan('orbital:uptime', ['--force' => true]);

    expect($monitor->fresh()->name)->toBe('Nuovo nome')
        ->and($monitor->fresh()->project_id)->toBe($this->project->id)
        ->and(UptimeMonitor::count())->toBe(1);
});

it('se la lettura non riesce tiene i monitor, segna l\'errore e riprova al minuto dopo', function () {
    $monitor = UptimeMonitor::query()->create(['name' => 'Orbital', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now(), 'project_id' => $this->project->id]);
    Http::fakeSequence(CHECK_URL . '/*')
        ->push('Bad gateway', 502)
        ->push('Bad gateway', 502)
        ->push(metricsFor(['Orbital' => 1]));

    $this->artisan('orbital:uptime')->assertSuccessful();
    $connection = UptimeKumaConnection::current();
    $since = $connection->error_at;

    expect($connection->error)->toBe(UptimeKumaError::Unreachable)
        ->and($connection->checked_at)->toBeNull()
        ->and($monitor->fresh()->seen_at)->not->toBeNull()
        ->and(UptimeHeartbeat::count())->toBe(0);

    $this->travel(1)->minutes();
    $this->artisan('orbital:uptime');
    expect(UptimeKumaConnection::current()->error_at->equalTo($since))->toBeTrue();

    $this->artisan('orbital:uptime');
    expect(UptimeKumaConnection::current()->error)->toBeNull()
        ->and(UptimeHeartbeat::count())->toBe(1);
});

it('non tiene aperta una transazione durante la chiamata a Uptime Kuma', function () {
    $levels = [];
    Http::fake(function () use (&$levels) {
        $levels[] = DB::transactionLevel();

        return Http::response(metricsFor(['Orbital' => 1]));
    });

    $this->artisan('orbital:uptime', ['--force' => true]);

    // RefreshDatabase apre già una transazione: la chiamata non ne aggiunge altre.
    expect($levels)->toBe([1]);
});

it('elimina i controlli più vecchi di 30 giorni', function () {
    $monitor = UptimeMonitor::query()->create(['name' => 'Orbital', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now()]);
    UptimeHeartbeat::query()->create(['uptime_monitor_id' => $monitor->id, 'status' => UptimeStatus::Up, 'checked_at' => now()->subDays(31)]);
    UptimeHeartbeat::query()->create(['uptime_monitor_id' => $monitor->id, 'status' => UptimeStatus::Up, 'checked_at' => now()->subDays(29)]);

    $this->artisan('model:prune', ['--model' => [UptimeHeartbeat::class]])->assertSuccessful();

    expect(UptimeHeartbeat::count())->toBe(1);
});
