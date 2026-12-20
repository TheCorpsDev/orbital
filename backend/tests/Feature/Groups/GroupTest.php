<?php

use App\Models\User;
use App\Models\Group;
use App\Models\Repository;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Sanctum::actingAs(User::factory()->create());
});

it('elenca gli insiemi in ordine di posizione', function () {
    Group::factory()->create(['name' => 'Secondo', 'position' => 2]);
    Group::factory()->create(['name' => 'Primo', 'position' => 1]);

    $this->getJson('/api/v1/groups')->assertOk()->assertJsonPath('data.0.name', 'Primo');
});

it('crea un tag in coda con descrizione facoltativa', function () {
    Group::factory()->create(['position' => 3]);

    $this->postJson('/api/v1/groups', ['name' => 'Lavoro', 'color' => 'violet', 'description' => '  Clienti con contratto  '])
        ->assertCreated()
        ->assertJsonPath('data.position', 4)
        ->assertJsonPath('data.description', 'Clienti con contratto');
});

it('rifiuta un nome già usato', function () {
    Group::factory()->create(['name' => 'Clienti']);

    $this->postJson('/api/v1/groups', ['name' => 'Clienti', 'color' => 'blue'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('name');
});

it('valida il colore', function () {
    $this->postJson('/api/v1/groups', ['name' => 'X', 'color' => 'fucsia'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('color');
});

it('rinomina un insieme mantenendo lo stesso nome senza conflitti', function () {
    $group = Group::factory()->create(['name' => 'Clienti']);

    $this->patchJson("/api/v1/groups/{$group->id}", ['name' => 'Clienti', 'color' => 'green'])
        ->assertOk()
        ->assertJsonPath('data.color', 'green');
});

it('elimina un insieme lasciando i repository', function () {
    $group = Group::factory()->create();
    $repository = Repository::factory()->create();
    $group->projects()->attach($repository->project);

    $this->deleteJson("/api/v1/groups/{$group->id}")->assertOk();

    expect(Group::count())->toBe(0)->and($repository->fresh())->not->toBeNull();
});

it('riordina gli insiemi', function () {
    [$a, $b] = Group::factory()->count(2)->create()->all();

    $this->putJson('/api/v1/groups/order', ['group_ids' => [$b->id, $a->id]])->assertOk();

    expect($b->fresh()->position)->toBe(0)->and($a->fresh()->position)->toBe(1);
});

it('modifica e toglie la descrizione di un tag', function () {
    $group = Group::factory()->create(['description' => 'Vecchia']);

    $this->patchJson("/api/v1/groups/{$group->id}", ['description' => 'Nuova'])->assertOk()->assertJsonPath('data.description', 'Nuova');
    $this->patchJson("/api/v1/groups/{$group->id}", ['description' => ''])->assertOk()->assertJsonPath('data.description', null);
    $this->patchJson("/api/v1/groups/{$group->id}", ['name' => 'Rinominato'])->assertOk()->assertJsonPath('data.name', 'Rinominato');
});

it('rifiuta un ordine incompleto', function () {
    [$a] = Group::factory()->count(2)->create()->all();

    $this->putJson('/api/v1/groups/order', ['group_ids' => [$a->id]])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('group_ids');
});

it('crea un tag con icona e la modifica, rifiutando icone inesistenti', function () {
    $id = $this->postJson('/api/v1/groups', ['name' => 'Clienti', 'color' => 'green', 'icon' => 'users'])
        ->assertCreated()->assertJsonPath('data.icon', 'users')->json('data.id');

    $this->patchJson("/api/v1/groups/{$id}", ['icon' => 'rocket'])->assertOk()->assertJsonPath('data.icon', 'rocket')->assertJsonPath('data.name', 'Clienti');
    $this->postJson('/api/v1/groups', ['name' => 'Altro', 'color' => 'blue'])->assertCreated()->assertJsonPath('data.icon', 'tag');
    $this->patchJson("/api/v1/groups/{$id}", ['icon' => 'drago'])->assertUnprocessable()->assertJsonValidationErrors('icon');
});
