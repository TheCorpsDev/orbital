<?php

use App\Models\User;
use App\Models\Group;
use App\Enums\CiStatus;
use App\Enums\UpdateType;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Sanctum::actingAs(User::factory()->create());
    $this->repo = Repository::factory()->followed()->create();
});

it('raggruppa le PR Dependabot e calcola le statistiche', function () {
    PullRequest::factory()->for($this->repo)->dependabot(UpdateType::Patch)->create();
    PullRequest::factory()->for($this->repo)->dependabot(UpdateType::Major)->create();
    PullRequest::factory()->for($this->repo)->dependabot(UpdateType::Minor, CiStatus::Pending)->create();
    PullRequest::factory()->for($this->repo)->dependabot(UpdateType::Minor, CiStatus::Failure)->create();
    WorkflowRun::factory()->for($this->repo)->count(3)->create();
    WorkflowRun::factory()->for($this->repo)->failed()->create();
    WorkflowRun::factory()->for($this->repo)->create(['workflow_name' => 'deploy.yml']);

    $this->getJson("/api/v1/projects/{$this->repo->project_id}")
        ->assertOk()
        ->assertJsonCount(1, 'data.buckets.ready')
        ->assertJsonCount(1, 'data.buckets.major')
        ->assertJsonCount(1, 'data.buckets.pending')
        ->assertJsonCount(1, 'data.buckets.failing')
        ->assertJsonCount(3, 'data.recent_runs')
        ->assertJsonPath('data.stats.success_rate', 80)
        ->assertJsonPath('data.counts.pull_requests', 4)
        ->assertJsonPath('data.repositories.0.settings.merge_method', 'squash')
        ->assertJsonPath('data.last_deploy_at', fn ($v) => $v !== null);
});

it('mostra a parte le PR aperte a mano, fuori dai gruppi Dependabot', function () {
    PullRequest::factory()->for($this->repo)->create(['title' => 'Nuova funzione']);
    PullRequest::factory()->for($this->repo)->dependabot(UpdateType::Patch)->create();

    $this->getJson("/api/v1/projects/{$this->repo->project_id}")
        ->assertOk()
        ->assertJsonCount(1, 'data.buckets.others')
        ->assertJsonPath('data.buckets.others.0.title', 'Nuova funzione')
        ->assertJsonCount(1, 'data.buckets.ready')
        ->assertJsonPath('data.counts.pull_requests', 2);
});

it('restituisce 404 per un progetto inesistente', function () {
    $this->getJson('/api/v1/projects/999')->assertNotFound();
});

it('salva le impostazioni del progetto', function () {
    $this->patchJson("/api/v1/repositories/{$this->repo->id}/settings", [
        'auto_merge' => true,
        'merge_method' => 'rebase',
        'deploy_workflow' => 'deploy.yml',
    ])->assertOk()
        ->assertJsonPath('data.repositories.0.settings.auto_merge', true)
        ->assertJsonPath('data.repositories.0.settings.merge_method', 'rebase')
        ->assertJsonPath('data.repositories.0.settings.deploy_workflow', 'deploy.yml');
});

it('valida il metodo di merge', function () {
    $this->patchJson("/api/v1/repositories/{$this->repo->id}/settings", ['merge_method' => 'fast-forward'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('merge_method');
});

it('filtra le PR per Dependabot e tipo di aggiornamento', function () {
    PullRequest::factory()->for($this->repo)->dependabot(UpdateType::Major)->create();
    PullRequest::factory()->for($this->repo)->dependabot(UpdateType::Patch)->create();
    PullRequest::factory()->for($this->repo)->create();

    $this->getJson('/api/v1/pull-requests?dependabot=1&update_type=major')->assertJsonCount(1, 'data');
    $this->getJson("/api/v1/pull-requests?repository_id={$this->repo->id}")->assertJsonCount(3, 'data');
});

it('filtra le esecuzioni per esito', function () {
    WorkflowRun::factory()->for($this->repo)->failed()->create();
    WorkflowRun::factory()->for($this->repo)->running()->create();
    WorkflowRun::factory()->for($this->repo)->create();

    $this->getJson('/api/v1/runs?outcome=fail')->assertJsonCount(1, 'data')->assertJsonPath('data.0.outcome', 'fail');
    $this->getJson('/api/v1/runs?outcome=run')->assertJsonCount(1, 'data');
});

it('filtra le esecuzioni per repository, progetto e insieme, solo tra i repository seguiti', function () {
    $group = Group::factory()->create();
    $this->repo->project->groups()->attach($group);
    $sibling = Repository::factory()->followed()->create(['project_id' => $this->repo->project_id]);
    $other = Repository::factory()->followed()->create();
    $hidden = Repository::factory()->create(['project_id' => $this->repo->project_id]);
    [$mine, $second, $third] = array_map(fn (Repository $r): int => WorkflowRun::factory()->for($r)->create()->id, [$this->repo, $sibling, $other]);
    WorkflowRun::factory()->for($hidden)->create();
    $ids = fn (string $query): array => collect($this->getJson('/api/v1/runs' . $query)->assertOk()->json('data'))->pluck('id')->sort()->values()->all();

    expect($ids(''))->toBe([$mine, $second, $third])
        ->and($ids("?repository_id={$this->repo->id}"))->toBe([$mine])
        ->and($ids("?repository_id={$hidden->id}"))->toBe([])
        ->and($ids("?project_id={$this->repo->project_id}"))->toBe([$mine, $second])
        ->and($ids("?group_id={$group->id}"))->toBe([$mine, $second]);
});

it('con latest restituisce solo i workflow la cui ultima esecuzione sul branch principale è fallita', function () {
    // tests.yml: fallito ieri, poi tornato verde → non è più rotto.
    WorkflowRun::factory()->for($this->repo)->failed()->create(['workflow_name' => 'tests.yml', 'run_started_at' => now()->subDay()]);
    WorkflowRun::factory()->for($this->repo)->create(['workflow_name' => 'tests.yml', 'run_started_at' => now()->subHour()]);
    // deploy.yml: verde, poi fallito → ancora rotto, anche con un'esecuzione in corso più recente.
    WorkflowRun::factory()->for($this->repo)->create(['workflow_name' => 'deploy.yml', 'run_started_at' => now()->subDay()]);
    $broken = WorkflowRun::factory()->for($this->repo)->failed()->create(['workflow_name' => 'deploy.yml', 'run_started_at' => now()->subHour()]);
    WorkflowRun::factory()->for($this->repo)->running()->create(['workflow_name' => 'deploy.yml', 'run_started_at' => now()->subMinute()]);
    // lint.yml: fallito solo su un altro branch → non conta.
    WorkflowRun::factory()->for($this->repo)->failed()->create(['workflow_name' => 'lint.yml', 'head_branch' => 'feature/x', 'run_started_at' => now()->subHour()]);

    $this->getJson('/api/v1/runs?outcome=fail&latest=1')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $broken->id);
    $this->getJson('/api/v1/runs?outcome=fail')->assertJsonCount(3, 'data');
});

it('salva l\'intervallo di sincronizzazione solo tra i valori ammessi', function () {
    $this->patchJson('/api/v1/settings', ['sync_interval_minutes' => 5])->assertOk()->assertJsonPath('data.sync_interval_minutes', 5);
    $this->patchJson('/api/v1/settings', ['sync_interval_minutes' => 7])->assertUnprocessable();
});
