<?php

use App\Models\User;
use App\Models\Issue;
use App\Mail\AlertMail;
use App\Models\Project;
use App\Enums\UpdateType;
use App\Models\Repository;
use App\Events\IssueOpened;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use App\Events\PullRequestSynced;
use App\Models\InboxNotification;
use Illuminate\Http\Client\Request;
use App\Events\WorkflowRunCompleted;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use App\Support\Notifications\NotificationSettings;

beforeEach(function () {
    config(['orbital.telegram.bot_token' => 'bot-test']);
    Http::fake(['api.telegram.org/*' => Http::response(['ok' => true, 'result' => []])]);
    Mail::fake();
    User::factory()->create(['email' => 'g@example.com']);
    $this->repo = Repository::factory()->followed()->create(['name' => 'whoami-cms']);
    NotificationSettings::update(['telegram_chat_id' => '12345678', 'quiet_enabled' => false]);
});

it('avvisa su Telegram e in app quando la CI fallisce su main', function () {
    $run = WorkflowRun::factory()->for($this->repo)->failed()->create(['workflow_name' => 'tests.yml']);

    WorkflowRunCompleted::dispatch($run);

    $notification = InboxNotification::first();
    expect($notification->title)->toBe('tests.yml fallita su main')
        ->and($notification->type)->toBe('ci')
        ->and($notification->channels)->toBe(['telegram']);
    Http::assertSent(fn (Request $r) => str_contains($r->url(), 'sendMessage') && $r['chat_id'] === '12345678' && $r['disable_notification'] === false);
});

it('non avvisa per le esecuzioni riuscite o annullate', function () {
    WorkflowRunCompleted::dispatch(WorkflowRun::factory()->for($this->repo)->create());
    WorkflowRunCompleted::dispatch(WorkflowRun::factory()->for($this->repo)->create(['conclusion' => 'cancelled']));

    expect(InboxNotification::count())->toBe(0);
});

it('rispetta gli avvisi Telegram del progetto', function () {
    $this->repo->update(['telegram_alerts' => false]);

    WorkflowRunCompleted::dispatch(WorkflowRun::factory()->for($this->repo)->failed()->create());

    expect(InboxNotification::first()->channels)->toBe([]);
    Http::assertNothingSent();
});

it('invia senza suono durante le ore di silenzio', function () {
    NotificationSettings::update(['quiet_enabled' => true, 'quiet_from' => '00:00', 'quiet_to' => '23:59']);

    WorkflowRunCompleted::dispatch(WorkflowRun::factory()->for($this->repo)->failed()->create());

    Http::assertSent(fn (Request $r) => $r['disable_notification'] === true);
});

it('avvisa di una nuova major anche via email', function () {
    $pr = PullRequest::factory()->for($this->repo)->dependabot(UpdateType::Major)->create();

    PullRequestSynced::dispatch($pr);

    expect(InboxNotification::first()->title)->toBe('Major da valutare: axios 1.7.7 → 1.7.9');
    Mail::assertSent(AlertMail::class, fn (AlertMail $m) => $m->hasTo('g@example.com'));
});

it('raggruppa le PR pronte in un solo avviso, una volta sola', function () {
    PullRequest::factory()->for($this->repo)->dependabot()->count(3)->create();

    $this->artisan('orbital:notify-ready')->assertSuccessful();
    $this->artisan('orbital:notify-ready')->assertSuccessful();

    expect(InboxNotification::count())->toBe(1)
        ->and(InboxNotification::first()->title)->toBe('3 PR pronte al merge');
});

it('elenca su Telegram il progetto e il link di ogni PR pronta', function () {
    config(['app.frontend_url' => 'https://orbital.test']);
    NotificationSettings::update(['matrix' => ['prs_ready' => ['telegram' => true, 'push' => false, 'email' => false]]]);
    $this->repo->update(['project_id' => Project::query()->create(['name' => 'Portfolio'])->id]);
    $first = PullRequest::factory()->for($this->repo)->dependabot()->create();
    $second = PullRequest::factory()->for(Repository::factory()->followed()->create(['name' => 'hubshop']))->dependabot()->create();

    $this->artisan('orbital:notify-ready')->assertSuccessful();

    Http::assertSent(fn (Request $r) => str_contains($r['text'], "<b>Portfolio</b>\naxios 1.7.7 → 1.7.9\nhttps://orbital.test/pull-request/{$first->id}")
        && str_contains($r['text'], 'hubshop</b>')
        && str_contains($r['text'], "https://orbital.test/pull-request/{$second->id}")
        && str_contains($r['text'], 'https://orbital.test/dependabot'));
});

it('invia il riepilogo giornaliero solo se attivo', function () {
    $this->artisan('orbital:digest')->assertSuccessful();
    Mail::assertNothingSent();

    NotificationSettings::update(['digest' => 'daily']);
    $this->artisan('orbital:digest')->assertSuccessful();
    Mail::assertSent(AlertMail::class);
});

it('porta alla pagina Issue filtrata per progetto quando arriva una nuova issue', function () {
    $project = Project::query()->create(['name' => 'Whoami']);
    $this->repo->update(['project_id' => $project->id]);
    $issue = Issue::factory()->for($this->repo)->create();

    IssueOpened::dispatch($issue);

    expect(InboxNotification::first()->url)->toBe('/issue?progetto=' . $project->id);
});

it('invia un solo avviso per ogni evento dei webhook', function () {
    WorkflowRunCompleted::dispatch(WorkflowRun::factory()->for($this->repo)->failed()->create());

    expect(InboxNotification::count())->toBe(1);
    Http::assertSentCount(1);

    PullRequestSynced::dispatch(PullRequest::factory()->for($this->repo)->dependabot(UpdateType::Major)->create());
    IssueOpened::dispatch(Issue::factory()->for($this->repo)->create());

    expect(InboxNotification::count())->toBe(3);
});
