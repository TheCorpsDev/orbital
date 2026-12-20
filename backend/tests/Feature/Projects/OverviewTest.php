<?php

use App\Models\User;
use App\Models\Group;
use App\Models\Issue;
use App\Enums\CiStatus;
use App\Enums\UpdateType;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use Laravel\Sanctum\Sanctum;
use App\Jobs\SyncRepositoryJob;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    Sanctum::actingAs(User::factory()->create());
    $this->hubshop = Repository::factory()->followed()->create(['name' => 'hubshop']);
    $this->hubshop->project->groups()->attach(Group::factory()->create(['name' => 'Clienti']));
    PullRequest::factory()->for($this->hubshop)->dependabot(UpdateType::Patch)->create();
    PullRequest::factory()->for($this->hubshop)->dependabot(UpdateType::Minor)->create();
    PullRequest::factory()->for($this->hubshop)->dependabot(UpdateType::Major, CiStatus::Failure)->create();
    PullRequest::factory()->for($this->hubshop)->create();
    Issue::factory()->for($this->hubshop)->count(2)->create();
    WorkflowRun::factory()->for($this->hubshop)->failed()->create(['run_started_at' => now()]);
    WorkflowRun::factory()->for($this->hubshop)->create(['run_started_at' => now()->subHour()]);

    Repository::factory()->create(['name' => 'non-seguito']);
});

it('calcola i riquadri e le schede dei progetti visibili', function () {
    $this->getJson('/api/v1/overview')
        ->assertOk()
        ->assertJsonPath('data.kpis.ready_prs', 2)
        ->assertJsonPath('data.kpis.major_prs', 1)
        ->assertJsonPath('data.kpis.failed_workflows', 1)
        ->assertJsonPath('data.counters.updates', 3)
        ->assertJsonCount(1, 'data.projects')
        ->assertJsonPath('data.projects.0.open_prs', 4)
        ->assertJsonPath('data.projects.0.dependabot_prs', 3)
        ->assertJsonPath('data.projects.0.open_issues', 2)
        ->assertJsonPath('data.projects.0.ci', 'fail')
        ->assertJsonPath('data.projects.0.groups.0.name', 'Clienti')
        ->assertJsonCount(12, 'data.projects.0.history');
});

it('esclude i progetti archiviati in Orbital', function () {
    $this->hubshop->update(['archived_in_orbital_at' => now()]);

    $this->getJson('/api/v1/overview')->assertJsonCount(0, 'data.projects');
});

it('accoda la sincronizzazione di tutti i progetti', function () {
    Queue::fake();

    $this->postJson('/api/v1/sync')->assertOk()->assertJsonPath('data.queued', 1);
    Queue::assertPushed(SyncRepositoryJob::class, 1);
});

it('lo schedulatore accoda solo i repository scaduti', function () {
    Queue::fake();
    Repository::factory()->followed()->create(['activity_synced_at' => now()]);

    $this->artisan('orbital:sync')->assertSuccessful();

    Queue::assertPushed(SyncRepositoryJob::class, 1);
});
