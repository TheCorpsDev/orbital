<?php

use App\Models\User;
use App\Models\Group;
use App\Models\Repository;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Sanctum::actingAs(User::factory()->create());
});

it('elenca i repository con prima i seguiti', function () {
    Repository::factory()->create(['full_name' => 'g/b', 'is_followed' => false]);
    Repository::factory()->followed()->create(['full_name' => 'g/a']);

    $this->getJson('/api/v1/repositories')
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.full_name', 'g/a');
});

it('filtra per testo, stato seguito e insieme', function () {
    $group = Group::factory()->create();
    Repository::factory()->followed()->create(['full_name' => 'g/orbital'])->project->groups()->attach($group);
    Repository::factory()->create(['full_name' => 'g/hubshop']);

    $this->getJson('/api/v1/repositories?search=orb')->assertJsonCount(1, 'data');
    $this->getJson('/api/v1/repositories?followed=0')->assertJsonPath('data.0.full_name', 'g/hubshop');
    $this->getJson("/api/v1/repositories?group_id={$group->id}")->assertJsonPath('data.0.full_name', 'g/orbital');
});

it('segue un repository e ne imposta gli insiemi', function () {
    $repository = Repository::factory()->create();
    $groups = Group::factory()->count(2)->create();

    $this->patchJson("/api/v1/repositories/{$repository->id}", [
        'is_followed' => true,
        'group_ids' => $groups->pluck('id')->all(),
    ])->assertOk()->assertJsonPath('data.is_followed', true)->assertJsonCount(2, 'data.groups');
});

it('restituisce 404 per un repository inesistente', function () {
    $this->patchJson('/api/v1/repositories/999', ['is_followed' => true])->assertNotFound();
});

it('valida gli insiemi indicati', function () {
    $repository = Repository::factory()->create();

    $this->patchJson("/api/v1/repositories/{$repository->id}", ['group_ids' => [999]])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('group_ids.0');
});

it('imposta e toglie il colore del progetto', function () {
    $repository = Repository::factory()->followed()->create();
    $url = "/api/v1/projects/{$repository->project_id}";

    $this->patchJson($url, ['color' => 'teal'])->assertOk()->assertJsonPath('data.color', 'teal');
    $this->patchJson("/api/v1/repositories/{$repository->id}", ['is_followed' => true])->assertJsonPath('data.color', 'teal');
    $this->patchJson($url, ['color' => null])->assertJsonPath('data.color', null);
    $this->patchJson($url, ['color' => 'arcobaleno'])->assertUnprocessable()->assertJsonValidationErrors('color');
});

it('salva in blocco la selezione del primo avvio', function () {
    [$a, $b] = Repository::factory()->count(2)->create()->all();
    $group = Group::factory()->create();

    $this->putJson('/api/v1/repositories/selection', ['items' => [
        ['id' => $a->id, 'is_followed' => true, 'group_ids' => [$group->id]],
        ['id' => $b->id, 'is_followed' => false, 'group_ids' => []],
    ]])->assertOk()->assertJsonPath('data.followed_repositories_count', 1);

    expect($a->fresh()->project->groups->pluck('id')->all())->toBe([$group->id]);
});
