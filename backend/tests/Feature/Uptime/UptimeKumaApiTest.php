<?php

use App\Models\User;
use App\Models\Repository;
use App\Enums\UptimeStatus;
use Laravel\Sanctum\Sanctum;
use App\Models\UptimeMonitor;
use App\Support\BusinessRules;
use App\Models\UptimeHeartbeat;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Client\Request;
use App\Models\UptimeKumaConnection;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Client\ConnectionException;

const KUMA_URL = 'https://uptime.example.com';
const KUMA_KEY = 'uk1_ChiaveDiProva1234567890wxyz';

/**
 * Testo di /metrics con i monitor indicati.
 *
 * @param array<string, int> $monitors Nome => stato (0 giù, 1 su, 2 in attesa, 3 manutenzione).
 *
 * @return string
 */
function kumaMetrics(array $monitors): string
{
    $lines = ['# HELP monitor_status Monitor Status', '# TYPE monitor_status gauge'];

    foreach ($monitors as $name => $status) {
        $labels = 'monitor_name="' . $name . '",monitor_type="http",monitor_url="https://' . strtolower($name) . '.example.com",monitor_hostname="null",monitor_port="null"';
        $lines[] = "monitor_status{{$labels}} {$status}";
        $lines[] = "monitor_response_time{{$labels}} 120";
        $lines[] = "monitor_cert_days_remaining{{$labels}} 40";
    }

    return implode("\n", $lines) . "\n";
}

beforeEach(function () {
    $this->withHeader('Accept-Language', 'it');
});

it('richiede l\'accesso', function () {
    $this->getJson('/api/v1/uptime-kuma')->assertUnauthorized();
    $this->putJson('/api/v1/uptime-kuma', ['url' => KUMA_URL, 'api_key' => KUMA_KEY, 'interval_minutes' => 1])->assertUnauthorized();
    $this->deleteJson('/api/v1/uptime-kuma')->assertUnauthorized();
    $this->postJson('/api/v1/uptime-kuma/check')->assertUnauthorized();
    $this->getJson('/api/v1/uptime-monitors')->assertUnauthorized();
    $this->patchJson('/api/v1/uptime-monitors/1', ['project_id' => null])->assertUnauthorized();
});

describe('con accesso', function () {
    beforeEach(function () {
        Sanctum::actingAs(User::factory()->create());
    });

    it('parte scollegato', function () {
        $this->getJson('/api/v1/uptime-kuma')
            ->assertOk()
            ->assertJsonPath('data.configured', false)
            ->assertJsonPath('data.interval_minutes', 1)
            ->assertJsonPath('data.intervals', [1, 5, 15])
            ->assertJsonPath('data.error', null);
    });

    it('verifica indirizzo e chiave, salva la chiave cifrata senza mai restituirla e legge i monitor', function () {
        Http::fake([KUMA_URL . '/metrics' => Http::response(kumaMetrics(['Orbital' => 1, 'Grafana' => 0]))]);

        $this->putJson('/api/v1/uptime-kuma', ['url' => KUMA_URL . '/metrics/', 'api_key' => '  ' . KUMA_KEY . "\n", 'interval_minutes' => 5])
            ->assertOk()
            ->assertJsonPath('message', 'Uptime Kuma collegato.')
            ->assertJsonPath('data.configured', true)
            ->assertJsonPath('data.url', KUMA_URL)
            ->assertJsonPath('data.key_last4', 'wxyz')
            ->assertJsonPath('data.interval_minutes', 5)
            ->assertJsonPath('data.monitors_count', 2)
            ->assertJsonPath('data.linked_count', 0)
            ->assertDontSee(KUMA_KEY);

        Http::assertSent(fn (Request $r) => $r->hasHeader('Authorization', 'Basic ' . base64_encode(':' . KUMA_KEY)));
        expect(DB::table('uptime_kuma_connections')->value('api_key'))->not->toContain('uk1_')
            ->and(UptimeKumaConnection::current()->api_key)->toBe(KUMA_KEY)
            ->and(UptimeHeartbeat::count())->toBe(2);

        $this->getJson('/api/v1/uptime-kuma')->assertDontSee(KUMA_KEY);
    });

    it('valida il formato di indirizzo, chiave e intervallo', function () {
        $this->putJson('/api/v1/uptime-kuma', ['url' => 'uptime.example.com', 'api_key' => 'chiave con spazi', 'interval_minutes' => 2])
            ->assertUnprocessable()
            ->assertJsonPath('errors.url.0', 'Scrivi l\'indirizzo completo di Uptime Kuma, per esempio https://uptime.esempio.it.')
            ->assertJsonPath('errors.api_key.0', 'La chiave API non può contenere spazi.')
            ->assertJsonValidationErrors('interval_minutes');
    });

    it('chiede la chiave se non ce n\'è una salvata', function () {
        Http::fake();

        $this->putJson('/api/v1/uptime-kuma', ['url' => KUMA_URL, 'api_key' => '', 'interval_minutes' => 1])
            ->assertUnprocessable()
            ->assertJsonPath('errors.api_key.0', 'Incolla la chiave API creata in Uptime Kuma › Impostazioni › Chiavi API.');

        Http::assertNothingSent();
    });

    it('spiega perché il collegamento non riesce e non salva nulla', function (mixed $response, string $field, string $message) {
        Http::fake([KUMA_URL . '/*' => $response]);

        $this->putJson('/api/v1/uptime-kuma', ['url' => KUMA_URL, 'api_key' => KUMA_KEY, 'interval_minutes' => 1])
            ->assertUnprocessable()
            ->assertJsonPath("errors.{$field}.0", $message);

        expect(UptimeKumaConnection::current()->isConfigured())->toBeFalse()
            ->and(UptimeMonitor::count())->toBe(0);
    })->with([
        'chiave rifiutata' => [fn () => Http::response('Unauthorized', 401), 'api_key', 'Uptime Kuma ha rifiutato la chiave API: controlla che sia attiva.'],
        'non è Uptime Kuma' => [fn () => Http::response('<!doctype html><title>Ciao</title>'), 'url', 'A questo indirizzo non risponde Uptime Kuma: controlla l\'indirizzo.'],
        'pagina inesistente' => [fn () => Http::response('Not found', 404), 'url', 'A questo indirizzo non risponde Uptime Kuma: controlla l\'indirizzo.'],
        'errore del server' => [fn () => Http::response('Bad gateway', 502), 'url', 'Uptime Kuma non risponde a questo indirizzo: riprova tra poco.'],
        'non raggiungibile' => [fn () => throw new ConnectionException('timeout'), 'url', 'Uptime Kuma non risponde a questo indirizzo: riprova tra poco.'],
    ]);

    it('cambia solo l\'intervallo senza richiamare Uptime Kuma', function () {
        UptimeKumaConnection::current()->update(['url' => KUMA_URL, 'api_key' => KUMA_KEY, 'key_last4' => 'wxyz']);
        Http::fake();

        $this->putJson('/api/v1/uptime-kuma', ['url' => KUMA_URL, 'interval_minutes' => 15])
            ->assertOk()
            ->assertJsonPath('data.interval_minutes', 15)
            ->assertJsonPath('data.key_last4', 'wxyz');

        Http::assertNothingSent();
    });

    it('cambia indirizzo tenendo la chiave salvata', function () {
        UptimeKumaConnection::current()->update(['url' => KUMA_URL, 'api_key' => KUMA_KEY, 'key_last4' => 'wxyz']);
        Http::fake(['https://kuma.example.org/metrics' => Http::response(kumaMetrics(['Orbital' => 1]))]);

        $this->putJson('/api/v1/uptime-kuma', ['url' => 'https://kuma.example.org', 'interval_minutes' => 1])
            ->assertOk()
            ->assertJsonPath('data.url', 'https://kuma.example.org');

        Http::assertSent(fn (Request $r) => $r->hasHeader('Authorization', 'Basic ' . base64_encode(':' . KUMA_KEY)));
    });

    it('scollega Uptime Kuma tenendo monitor e collegamenti ai progetti', function () {
        UptimeKumaConnection::current()->update(['url' => KUMA_URL, 'api_key' => KUMA_KEY, 'key_last4' => 'wxyz', 'checked_at' => now()]);
        $project = Repository::factory()->create(['is_followed' => true])->project;
        UptimeMonitor::query()->create(['name' => 'Orbital', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now(), 'project_id' => $project->id]);

        $this->deleteJson('/api/v1/uptime-kuma')
            ->assertOk()
            ->assertJsonPath('message', 'Uptime Kuma scollegato.')
            ->assertJsonPath('data.configured', false)
            ->assertJsonPath('data.key_last4', null)
            ->assertJsonPath('data.url', KUMA_URL)
            ->assertJsonPath('data.linked_count', 1);
    });

    it('legge subito su richiesta e riporta l\'errore se Uptime Kuma non risponde', function () {
        UptimeKumaConnection::current()->update(['url' => KUMA_URL, 'api_key' => KUMA_KEY, 'checked_at' => now()]);
        Http::fakeSequence(KUMA_URL . '/*')
            ->push(kumaMetrics(['Orbital' => 1, 'Grafana' => 1, 'Home' => 1]))
            ->push('Unauthorized', 401);

        $this->postJson('/api/v1/uptime-kuma/check')
            ->assertOk()
            ->assertJsonPath('message', 'Connessione riuscita: 3 monitor letti.')
            ->assertJsonPath('data.error', null);

        $this->postJson('/api/v1/uptime-kuma/check')
            ->assertOk()
            ->assertJsonPath('message', 'Uptime Kuma ha rifiutato la chiave API: creane una nuova e sostituiscila.')
            ->assertJsonPath('data.error.code', 'unauthorized')
            ->assertJsonPath('data.monitors_count', 3);
    });

    it('elenca i monitor dal più grave, con uptime e ultimi controlli', function () {
        $project = Repository::factory()->create(['is_followed' => true])->project;
        $up = UptimeMonitor::query()->create(['name' => 'Orbital', 'type' => 'http', 'url' => 'https://orbital.example.com', 'status' => UptimeStatus::Up, 'response_ms' => 182, 'cert_days' => 64, 'seen_at' => now(), 'project_id' => $project->id]);
        $down = UptimeMonitor::query()->create(['name' => 'Webhook', 'type' => 'http', 'status' => UptimeStatus::Down, 'status_changed_at' => now()->subMinutes(6), 'seen_at' => now(), 'project_id' => $project->id]);
        UptimeMonitor::query()->create(['name' => 'Grafana', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now()]);

        // Orbital: 3 su e 1 giù nelle ultime 24 ore, più 4 su 10 giorni fa; i controlli in attesa non contano.
        foreach ([[UptimeStatus::Up, 1], [UptimeStatus::Down, 2], [UptimeStatus::Up, 3], [UptimeStatus::Up, 4], [UptimeStatus::Pending, 5]] as [$status, $hoursAgo]) {
            UptimeHeartbeat::query()->create(['uptime_monitor_id' => $up->id, 'status' => $status, 'checked_at' => now()->subHours($hoursAgo)]);
        }
        foreach (range(1, 4) as $i) {
            UptimeHeartbeat::query()->create(['uptime_monitor_id' => $up->id, 'status' => UptimeStatus::Up, 'checked_at' => now()->subDays(10)->subMinutes($i)]);
        }
        // Controllo oltre i 30 giorni: escluso.
        UptimeHeartbeat::query()->create(['uptime_monitor_id' => $up->id, 'status' => UptimeStatus::Down, 'checked_at' => now()->subDays(40)]);

        $this->getJson('/api/v1/uptime-monitors?project_id=' . $project->id)
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $down->id)
            ->assertJsonPath('data.0.status', 'down')
            ->assertJsonPath('data.0.uptime_30d', null)
            ->assertJsonPath('data.1.name', 'Orbital')
            ->assertJsonPath('data.1.url', 'https://orbital.example.com')
            ->assertJsonPath('data.1.response_ms', 182)
            ->assertJsonPath('data.1.cert_days', 64)
            ->assertJsonPath('data.1.uptime_24h', 75)
            ->assertJsonPath('data.1.uptime_30d', 87.5)
            ->assertJsonPath('data.1.heartbeats.9', 'up')
            ->assertJsonPath('data.1.heartbeats.0', 'down')
            ->assertJsonCount(10, 'data.1.heartbeats')
            ->assertJsonPath('data.1.project_id', $project->id)
            ->assertJsonPath('data.1.missing', false);

        $this->getJson('/api/v1/uptime-monitors')->assertOk()->assertJsonCount(3, 'data');
        $this->getJson('/api/v1/uptime-monitors?project_id=abc')->assertUnprocessable();
    });

    it('aggiorna subito l\'uptime di 24 ore e dopo qualche minuto quello di 30 giorni', function () {
        $monitor = UptimeMonitor::query()->create(['name' => 'Orbital', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now()]);
        $check = fn (UptimeStatus $status) => UptimeHeartbeat::query()->create(['uptime_monitor_id' => $monitor->id, 'status' => $status, 'checked_at' => now()]);
        $expect = fn (?int $day, ?int $month) => $this->getJson('/api/v1/uptime-monitors')->assertOk()
            ->assertJsonPath('data.0.uptime_24h', $day)
            ->assertJsonPath('data.0.uptime_30d', $month);

        // Un monitor senza controlli non resta in cache: il primo controllo si vede subito.
        $expect(null, null);
        $check(UptimeStatus::Up);
        $expect(100, 100);

        $check(UptimeStatus::Down);
        $expect(50, 100);

        $this->travel(BusinessRules::UPTIME_WINDOW_CACHE_SECONDS + 1)->seconds();
        $expect(50, 50);
    });

    it('collega e scollega un monitor a un progetto', function () {
        $project = Repository::factory()->create(['is_followed' => true])->project;
        $monitor = UptimeMonitor::query()->create(['name' => 'Orbital', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now()]);

        $this->patchJson("/api/v1/uptime-monitors/{$monitor->id}", ['project_id' => $project->id])
            ->assertOk()
            ->assertJsonPath('message', 'Monitor collegato al progetto.')
            ->assertJsonPath('data.project_id', $project->id);

        $this->patchJson("/api/v1/uptime-monitors/{$monitor->id}", ['project_id' => null])
            ->assertOk()
            ->assertJsonPath('message', 'Monitor scollegato.')
            ->assertJsonPath('data.project_id', null);
    });

    it('elimina un monitor sparito da Uptime Kuma quando viene scollegato', function () {
        $project = Repository::factory()->create(['is_followed' => true])->project;
        $monitor = UptimeMonitor::query()->create(['name' => 'Vecchio', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => null, 'project_id' => $project->id]);

        $this->patchJson("/api/v1/uptime-monitors/{$monitor->id}", ['project_id' => null])
            ->assertOk()
            ->assertJsonPath('data', null);

        expect(UptimeMonitor::find($monitor->id))->toBeNull();
    });

    it('rifiuta progetti inesistenti, monitor inesistenti e richieste senza progetto', function () {
        $monitor = UptimeMonitor::query()->create(['name' => 'Orbital', 'type' => 'http', 'status' => UptimeStatus::Up, 'seen_at' => now()]);

        $this->patchJson("/api/v1/uptime-monitors/{$monitor->id}", ['project_id' => 999])
            ->assertUnprocessable()
            ->assertJsonPath('errors.project_id.0', 'Il progetto non esiste o non lo segui più.');
        $this->patchJson("/api/v1/uptime-monitors/{$monitor->id}", [])->assertUnprocessable()->assertJsonValidationErrors('project_id');
        $this->patchJson('/api/v1/uptime-monitors/999', ['project_id' => null])->assertNotFound();
    });
});
