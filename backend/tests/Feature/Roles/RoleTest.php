<?php

use App\Models\User;
use App\Models\Repository;
use Laravel\Sanctum\Sanctum;
use App\Models\RepositoryRole;

beforeEach(fn () => $this->withHeader('Accept-Language', 'it'));

it('richiede l\'accesso', function () {
    $this->getJson('/api/v1/repository-roles')->assertUnauthorized();
});

describe('con accesso', function () {
    beforeEach(fn () => Sanctum::actingAs(User::factory()->create()));

    it('elenca i quattro ruoli predefiniti con il principale', function () {
        $this->getJson('/api/v1/repository-roles')->assertOk()->assertJsonCount(4, 'data')
            ->assertJsonPath('data.0.name', 'Codice')->assertJsonPath('data.0.is_main', true);
    });

    it('crea un ruolo e rifiuta un nome già usato', function () {
        $this->postJson('/api/v1/repository-roles', ['name' => 'Staging'])->assertCreated()->assertJsonPath('data.name', 'Staging');
        $this->postJson('/api/v1/repository-roles', ['name' => 'staging'])->assertUnprocessable()->assertJsonValidationErrors('name');
        $this->postJson('/api/v1/repository-roles', ['name' => ''])->assertUnprocessable();
    });

    it('rinomina un ruolo e cambia quello principale', function () {
        $deploy = RepositoryRole::where('name', 'Deploy')->firstOrFail();

        $this->patchJson("/api/v1/repository-roles/{$deploy->id}", ['name' => 'Rilascio'])->assertOk()->assertJsonPath('data.name', 'Rilascio');
        $this->patchJson("/api/v1/repository-roles/{$deploy->id}", ['name' => 'Codice'])->assertUnprocessable();
        $this->patchJson("/api/v1/repository-roles/{$deploy->id}", ['is_main' => true])->assertOk();

        expect(RepositoryRole::where('is_main', true)->count())->toBe(1)->and($deploy->fresh()->is_main)->toBeTrue();
    });

    it('elimina un ruolo non usato ma non quello principale', function () {
        $other = RepositoryRole::where('name', 'Altro')->firstOrFail();
        $this->deleteJson("/api/v1/repository-roles/{$other->id}")->assertOk();
        expect(RepositoryRole::find($other->id))->toBeNull();

        $main = RepositoryRole::where('is_main', true)->firstOrFail();
        $this->deleteJson("/api/v1/repository-roles/{$main->id}")->assertUnprocessable();
    });

    it('sposta i repository sul ruolo scelto eliminando un ruolo in uso', function () {
        $deploy = RepositoryRole::where('name', 'Deploy')->firstOrFail();
        $docs = RepositoryRole::where('name', 'Documentazione')->firstOrFail();
        $repo = Repository::factory()->followed()->create(['project_role_id' => $deploy->id]);

        $this->deleteJson("/api/v1/repository-roles/{$deploy->id}")->assertUnprocessable()->assertJsonValidationErrors('move_to');
        $this->deleteJson("/api/v1/repository-roles/{$deploy->id}", ['move_to' => $deploy->id])->assertUnprocessable();
        $this->deleteJson("/api/v1/repository-roles/{$deploy->id}", ['move_to' => $docs->id])->assertOk();

        expect($repo->fresh()->project_role_id)->toBe($docs->id);
    });

    it('espone colore, icona e descrizione dei ruoli predefiniti', function () {
        $this->getJson('/api/v1/repository-roles')->assertOk()
            ->assertJsonPath('data.0.color', 'blue')->assertJsonPath('data.0.icon', 'terminal')
            ->assertJsonPath('data.0.description', 'Il repository principale del progetto');
    });

    it('crea un ruolo con aspetto e descrizione e li modifica', function () {
        $id = $this->postJson('/api/v1/repository-roles', ['name' => 'Staging', 'color' => 'teal', 'icon' => 'server', 'description' => 'Server di prova'])
            ->assertCreated()->assertJsonPath('data.color', 'teal')->assertJsonPath('data.icon', 'server')->assertJsonPath('data.description', 'Server di prova')->json('data.id');

        $this->patchJson("/api/v1/repository-roles/{$id}", ['color' => 'pink', 'icon' => 'rocket', 'description' => ''])->assertOk()
            ->assertJsonPath('data.color', 'pink')->assertJsonPath('data.icon', 'rocket')->assertJsonPath('data.description', null)->assertJsonPath('data.name', 'Staging');

        $this->postJson('/api/v1/repository-roles', ['name' => 'Altro uno'])->assertCreated()
            ->assertJsonPath('data.color', 'gray')->assertJsonPath('data.icon', 'layers');
    });

    it('rifiuta colori e icone che non esistono', function () {
        $this->postJson('/api/v1/repository-roles', ['name' => 'X', 'color' => 'nero'])->assertUnprocessable()->assertJsonValidationErrors('color');
        $this->postJson('/api/v1/repository-roles', ['name' => 'X', 'icon' => 'drago'])->assertUnprocessable()->assertJsonValidationErrors('icon');
    });

    it('riordina i ruoli e rifiuta un ordine incompleto', function () {
        $ids = RepositoryRole::orderBy('position')->pluck('id')->all();
        $reversed = array_reverse($ids);

        $this->putJson('/api/v1/repository-roles/order', ['role_ids' => $reversed])->assertOk();
        expect(RepositoryRole::orderBy('position')->pluck('id')->all())->toBe($reversed);

        $this->putJson('/api/v1/repository-roles/order', ['role_ids' => [$ids[0]]])->assertUnprocessable()->assertJsonValidationErrors('role_ids');
    });
});
