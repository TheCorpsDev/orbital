<?php

use App\Models\User;
use App\Models\Repository;
use App\Models\WorkflowRun;
use Laravel\Sanctum\Sanctum;
use App\Jobs\SyncRepositoryJob;
use App\Models\GitHubInstallation;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Http\Client\Factory as HttpFactory;

beforeEach(function () {
    configureGitHubApp();
    Queue::fake();
    Sanctum::actingAs(User::factory()->create());
    $installation = GitHubInstallation::factory()->create(['github_id' => 55]);
    $this->repo = Repository::factory()->followed()->for($installation, 'installation')->create(['full_name' => 'o/r']);
    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/actions/runs/*/jobs*' => Http::response(['jobs' => [[
            'id' => 501, 'name' => 'phpunit', 'status' => 'completed', 'conclusion' => 'failure',
            'started_at' => '2026-11-03T10:00:00Z', 'completed_at' => '2026-11-03T10:04:12Z',
            'steps' => [
                ['number' => 1, 'name' => 'Checkout', 'status' => 'completed', 'conclusion' => 'success', 'started_at' => '2026-11-03T10:00:00Z', 'completed_at' => '2026-11-03T10:00:05Z'],
                ['number' => 2, 'name' => 'Test', 'status' => 'completed', 'conclusion' => 'failure', 'started_at' => '2026-11-03T10:00:06Z', 'completed_at' => '2026-11-03T10:04:12Z'],
            ],
        ]]]),
        'api.github.com/repos/o/r/actions/runs/*/artifacts' => Http::response(['artifacts' => [['id' => 1, 'name' => 'phpunit-report.xml', 'size_in_bytes' => 24576]]]),
        'api.github.com/repos/o/r/actions/jobs/501/logs' => Http::response("2026-11-03T10:00:01.000Z Run actions/checkout@v4\n2026-11-03T10:00:07.000Z FAILED Tests\\BookingTest\n"),
        'api.github.com/repos/o/r/actions/runs/*/rerun-failed-jobs' => Http::response([], 201),
        'api.github.com/repos/o/r/actions/runs/*/cancel' => Http::response([], 202),
    ]);
});

it('mostra job, step e artefatti di un\'esecuzione', function () {
    $run = WorkflowRun::factory()->for($this->repo)->failed()->create();

    $this->getJson("/api/v1/runs/{$run->id}")
        ->assertOk()
        ->assertJsonPath('data.jobs.0.outcome', 'fail')
        ->assertJsonPath('data.jobs.0.duration_seconds', 252)
        ->assertJsonPath('data.jobs.0.steps.1.name', 'Test')
        ->assertJsonPath('data.artifacts.0.size_bytes', 24576);
});

it('divide il log del job tra gli step', function () {
    $run = WorkflowRun::factory()->for($this->repo)->failed()->create();

    $this->getJson("/api/v1/runs/{$run->id}/jobs/501/log")
        ->assertOk()
        ->assertJsonPath('data.0.lines.0.text', 'Run actions/checkout@v4')
        ->assertJsonPath('data.1.lines.0.text', 'FAILED Tests\\BookingTest');
});

it('non chiede il log a GitHub mentre il job è in corso', function () {
    // Fake nuovo: quelli del beforeEach risponderebbero per primi con il job 501.
    Http::swap(new HttpFactory);
    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/actions/runs/*/jobs*' => Http::response(['jobs' => [[
            'id' => 502, 'name' => 'build', 'status' => 'in_progress', 'conclusion' => null,
            'steps' => [['number' => 1, 'name' => 'Build', 'status' => 'in_progress', 'conclusion' => null, 'started_at' => '2026-11-03T10:00:00Z']],
        ]]]),
    ]);
    $run = WorkflowRun::factory()->for($this->repo)->create();

    $this->getJson("/api/v1/runs/{$run->id}/jobs/502/log")
        ->assertOk()
        ->assertJsonPath('data.0.outcome', 'run')
        ->assertJsonPath('data.0.lines', []);

    Http::assertNotSent(fn (Request $request) => str_contains($request->url(), '/logs'));
});

it('restituisce gli step senza righe quando GitHub non ha più il log', function () {
    // Fake nuovo: quelli del beforeEach risponderebbero per primi con il job 501.
    Http::swap(new HttpFactory);
    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/actions/runs/*/jobs*' => Http::response(['jobs' => [[
            'id' => 503, 'name' => 'build', 'status' => 'completed', 'conclusion' => 'failure',
            'steps' => [['number' => 1, 'name' => 'Build', 'status' => 'completed', 'conclusion' => 'failure', 'started_at' => '2026-11-03T10:00:00Z']],
        ]]]),
        'api.github.com/repos/o/r/actions/jobs/503/logs' => Http::response('', 410),
    ]);
    $run = WorkflowRun::factory()->for($this->repo)->failed()->create();

    $this->getJson("/api/v1/runs/{$run->id}/jobs/503/log")
        ->assertOk()
        ->assertJsonPath('data.0.lines', []);
});

it('assegna le righe dell\'errore allo step fallito e non agli step saltati', function () {
    // Fake nuovo: quelli del beforeEach risponderebbero per primi con il job 501.
    Http::swap(new HttpFactory);
    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/actions/runs/*/jobs*' => Http::response(['jobs' => [[
            'id' => 504, 'name' => 'publish', 'status' => 'completed', 'conclusion' => 'failure',
            'steps' => [
                ['number' => 1, 'name' => 'Login', 'status' => 'completed', 'conclusion' => 'failure', 'started_at' => '2026-11-03T10:00:05Z', 'completed_at' => '2026-11-03T10:00:06Z'],
                ['number' => 2, 'name' => 'Build', 'status' => 'completed', 'conclusion' => 'skipped', 'started_at' => '2026-11-03T10:00:06Z', 'completed_at' => '2026-11-03T10:00:06Z'],
            ],
        ]]]),
        'api.github.com/repos/o/r/actions/jobs/504/logs' => Http::response("2026-11-03T10:00:05.100Z Run docker/login-action@v4\n2026-11-03T10:00:06.200Z ##[error]Username and password required\n"),
    ]);
    $run = WorkflowRun::factory()->for($this->repo)->failed()->create();

    $this->getJson("/api/v1/runs/{$run->id}/jobs/504/log")
        ->assertOk()
        ->assertJsonPath('data.0.lines.1.text', '##[error]Username and password required')
        ->assertJsonPath('data.1.lines', []);
});

it('riesegue i job falliti e accoda la sincronizzazione', function () {
    $run = WorkflowRun::factory()->for($this->repo)->failed()->create();

    $this->postJson('/api/v1/runs/rerun', ['ids' => [$run->id], 'failed_only' => true])->assertOk()->assertJsonPath('data.count', 1);

    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/rerun-failed-jobs'));
    expect($run->fresh()->status)->toBe('queued');
    Queue::assertPushed(SyncRepositoryJob::class);
});

it('non riesegue un\'esecuzione ancora in corso e non annulla una conclusa', function () {
    $running = WorkflowRun::factory()->for($this->repo)->running()->create();
    $done = WorkflowRun::factory()->for($this->repo)->create();

    $this->postJson('/api/v1/runs/rerun', ['ids' => [$running->id]])->assertUnprocessable();
    $this->postJson("/api/v1/runs/{$done->id}/cancel")->assertUnprocessable();
    $this->postJson("/api/v1/runs/{$running->id}/cancel")->assertOk();
});

it('calcola la salute dei workflow con i falliti in cima', function () {
    WorkflowRun::factory()->for($this->repo)->create(['workflow_name' => 'deploy.yml']);
    WorkflowRun::factory()->for($this->repo)->failed()->create(['workflow_name' => 'tests.yml', 'run_started_at' => now()]);
    WorkflowRun::factory()->for($this->repo)->create(['workflow_name' => 'tests.yml', 'run_started_at' => now()->subHour()]);

    $this->getJson('/api/v1/runs/health')
        ->assertOk()
        ->assertJsonPath('data.0.workflow', 'tests.yml')
        ->assertJsonPath('data.0.outcome', 'fail')
        ->assertJsonPath('data.0.success_rate', 50)
        ->assertJsonPath('data.1.success_rate', 100);
});

it('nella salute dei workflow conta solo i conclusi degli ultimi 30 giorni e mostra l\'ultima esecuzione', function () {
    $moment = now()->subHour();
    WorkflowRun::factory()->for($this->repo)->failed()->create(['workflow_name' => 'tests.yml', 'run_started_at' => now()->subDays(31)]);
    WorkflowRun::factory()->for($this->repo)->create(['workflow_name' => 'tests.yml', 'conclusion' => 'cancelled', 'run_started_at' => now()->subDay()]);
    WorkflowRun::factory()->for($this->repo)->failed()->create(['workflow_name' => 'tests.yml', 'run_started_at' => $moment]);
    // Partita nello stesso secondo della precedente: vale la più nuova.
    $latest = WorkflowRun::factory()->for($this->repo)->create(['workflow_name' => 'tests.yml', 'run_started_at' => $moment]);
    $running = WorkflowRun::factory()->for($this->repo)->running()->create(['workflow_name' => 'nightly.yml', 'run_started_at' => now()]);

    $health = collect($this->getJson('/api/v1/runs/health')->assertOk()->assertJsonCount(2, 'data')->json('data'))->keyBy('workflow');

    expect($health['tests.yml'])->toMatchArray(['outcome' => 'ok', 'latest_run_id' => $latest->id, 'success_rate' => 50])
        ->and($health['nightly.yml'])->toMatchArray(['outcome' => 'run', 'latest_run_id' => $running->id, 'success_rate' => null]);
});

it('riesegue in blocco e tiene registrate le esecuzioni già ripartite se GitHub fallisce su una successiva', function () {
    $first = WorkflowRun::factory()->for($this->repo)->failed()->create();
    $second = WorkflowRun::factory()->for($this->repo)->failed()->create();

    // Fake nuovo: quello del beforeEach risponderebbe 201 anche per la seconda esecuzione.
    Http::swap(new HttpFactory);
    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        "api.github.com/repos/o/r/actions/runs/{$second->github_id}/rerun-failed-jobs" => Http::response(['message' => 'Server Error'], 500),
        'api.github.com/repos/o/r/actions/runs/*/rerun-failed-jobs' => Http::response([], 201),
    ]);

    $this->postJson('/api/v1/runs/rerun', ['ids' => [$first->id, $second->id], 'failed_only' => true])
        ->assertStatus(Response::HTTP_BAD_GATEWAY);

    // La prima è già ripartita su GitHub: senza transazione il suo stato non torna indietro.
    expect($first->fresh()->status)->toBe('queued')
        ->and($second->fresh()->status)->toBe($second->status);
});
