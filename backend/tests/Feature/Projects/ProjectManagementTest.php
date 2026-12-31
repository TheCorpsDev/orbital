<?php

use App\Models\Task;
use App\Models\User;
use App\Models\Group;
use App\Models\Project;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use Laravel\Sanctum\Sanctum;
use App\Models\RepositoryRole;

function deployRole(): RepositoryRole
{
    return RepositoryRole::where('name', 'Deploy')->firstOrFail();
}

beforeEach(function () {
    $this->withHeader('Accept-Language', 'it');
    $this->public = Repository::factory()->followed()->create(['name' => 'worth-split']);
    $this->ops = Repository::factory()->followed()->create(['name' => 'worth-split-deploy', 'is_private' => true]);
});

it('richiede l\'accesso', function () {
    $this->getJson('/api/v1/projects')->assertUnauthorized();
    $this->postJson('/api/v1/projects', ['name' => 'X'])->assertUnauthorized();
});

describe('con accesso', function () {
    beforeEach(fn () => Sanctum::actingAs(User::factory()->create()));

    it('crea automaticamente un progetto per ogni repository', function () {
        expect($this->public->project)->not->toBeNull()
            ->and($this->public->project->name)->toBe('worth-split')
            ->and($this->public->fresh()->role->name)->toBe('Codice');
    });

    it('elenca i progetti con i repository e il ruolo', function () {
        $this->getJson('/api/v1/projects')->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.repositories.0.role', 'Codice');
    });

    it('crea un progetto unendo due repository e toglie il progetto rimasto vuoto', function () {
        $group = Group::factory()->create();
        $emptied = $this->ops->project_id;

        $id = $this->postJson('/api/v1/projects', [
            'name' => 'Worth Split', 'color' => 'teal', 'group_ids' => [$group->id],
            'repository_ids' => [$this->public->id, $this->ops->id],
        ])->assertCreated()->assertJsonCount(2, 'data.repositories')->json('data.id');

        expect(Project::find($emptied))->toBeNull()
            ->and($this->ops->fresh()->project_id)->toBe($id)
            ->and(Project::find($id)->groups)->toHaveCount(1);
    });

    it('sposta un repository in un altro progetto con un ruolo', function () {
        $this->patchJson("/api/v1/repositories/{$this->ops->id}", ['project_id' => $this->public->project_id, 'role_id' => deployRole()->id])->assertOk();

        expect($this->ops->fresh()->project_id)->toBe($this->public->project_id)
            ->and($this->ops->fresh()->role->name)->toBe('Deploy');
    });

    it('mantiene i task quando il progetto vuoto contiene dei task', function () {
        Task::factory()->for($this->ops->project)->create();
        $this->patchJson("/api/v1/repositories/{$this->ops->id}", ['project_id' => $this->public->project_id])->assertOk();

        expect(Project::count())->toBe(2);
    });

    it('somma i repository nel dettaglio e nella panoramica', function () {
        $this->patchJson("/api/v1/repositories/{$this->ops->id}", ['project_id' => $this->public->project_id, 'role_id' => deployRole()->id]);
        PullRequest::factory()->for($this->public)->create();
        PullRequest::factory()->for($this->ops)->create();
        WorkflowRun::factory()->for($this->ops)->failed()->create(['head_branch' => $this->ops->default_branch]);

        $this->getJson("/api/v1/projects/{$this->public->project_id}")->assertOk()
            ->assertJsonCount(2, 'data.repositories')
            ->assertJsonPath('data.counts.pull_requests', 2)
            ->assertJsonPath('data.ci', 'fail');
        $this->getJson('/api/v1/overview')->assertJsonCount(1, 'data.projects')
            ->assertJsonPath('data.projects.0.open_prs', 2)
            ->assertJsonCount(2, 'data.projects.0.repositories');
    });

    it('rinomina un progetto e valida i campi', function () {
        $this->patchJson("/api/v1/projects/{$this->public->project_id}", ['name' => 'Worth'])->assertOk()->assertJsonPath('data.name', 'Worth');
        $this->patchJson("/api/v1/projects/{$this->public->project_id}", ['name' => ''])->assertUnprocessable();
        $this->postJson('/api/v1/projects', ['name' => 'X', 'repository_ids' => [9999]])->assertUnprocessable();
    });

    it('elimina un progetto solo se non ha repository', function () {
        $this->deleteJson("/api/v1/projects/{$this->public->project_id}")->assertUnprocessable();

        $id = $this->postJson('/api/v1/projects', ['name' => 'Vuoto'])->assertCreated()->json('data.id');
        $this->deleteJson("/api/v1/projects/{$id}")->assertOk();
        expect(Project::find($id))->toBeNull();
    });

    it('filtra le liste per progetto', function () {
        $this->patchJson("/api/v1/repositories/{$this->ops->id}", ['project_id' => $this->public->project_id]);
        PullRequest::factory()->for($this->ops)->create();
        PullRequest::factory()->for(Repository::factory()->followed()->create())->create();

        $this->getJson("/api/v1/pull-requests?project_id={$this->public->project_id}")->assertOk()->assertJsonCount(1, 'data');
    });

    it('salva un solo ordine dei progetti, uguale in Panoramica e in Impostazioni', function () {
        $a = $this->public->project_id;
        $b = $this->ops->project_id;

        $this->putJson('/api/v1/projects/order', ['project_ids' => [$b, $a]])->assertOk();

        $this->getJson('/api/v1/overview')->assertJsonPath('data.projects.0.id', $b)->assertJsonPath('data.projects.1.id', $a);
        // Lo stesso ordine in Impostazioni › Progetti: un solo ordine per widget, barra laterale e impostazioni.
        $this->getJson('/api/v1/projects')->assertJsonPath('data.0.id', $b)->assertJsonPath('data.1.id', $a);

        $this->putJson('/api/v1/projects/order', ['project_ids' => [$a, $b]])->assertOk();
        $this->getJson('/api/v1/overview')->assertJsonPath('data.projects.0.id', $a);
        $this->getJson('/api/v1/projects')->assertJsonPath('data.0.id', $a);

        $this->putJson('/api/v1/projects/order', ['project_ids' => [9999]])->assertUnprocessable()->assertJsonValidationErrors('project_ids');
        $this->putJson('/api/v1/projects/order', ['project_ids' => []])->assertUnprocessable();
    });

    it('non crea progetti per i repository non seguiti e li crea o toglie seguendoli', function () {
        $repo = Repository::factory()->create(['name' => 'inutile']);
        expect($repo->project_id)->toBeNull();
        $this->getJson('/api/v1/projects')->assertJsonCount(2, 'data');

        $this->patchJson("/api/v1/repositories/{$repo->id}", ['is_followed' => true])->assertOk();
        $projectId = $repo->fresh()->project_id;
        expect($projectId)->not->toBeNull();
        $this->getJson('/api/v1/projects')->assertJsonCount(3, 'data');

        $this->patchJson("/api/v1/repositories/{$repo->id}", ['is_followed' => false])->assertOk();
        expect($repo->fresh()->project_id)->toBeNull()->and(Project::find($projectId))->toBeNull();
    });

    it('mostra in Impostazioni il progetto rimasto senza repository e permette di ricollegarne uno', function () {
        $project = $this->ops->project;
        Task::factory()->for($project)->create();
        // Repository eliminato da GitHub: la sincronizzazione toglie la sua riga, il progetto e i task restano.
        $this->ops->delete();

        $this->getJson('/api/v1/projects')->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonPath('data.1.id', $project->id)
            ->assertJsonPath('data.1.tasks_count', 1)
            ->assertJsonCount(0, 'data.1.repositories');
        $this->getJson('/api/v1/overview')->assertJsonCount(1, 'data.projects');

        $repo = Repository::factory()->followed()->create(['name' => 'worth-split-nuovo']);
        $own = $repo->project_id;
        $this->patchJson("/api/v1/repositories/{$repo->id}", ['project_id' => $project->id])->assertOk();

        expect(Project::find($own))->toBeNull()->and($project->tasks()->count())->toBe(1);
        $this->getJson('/api/v1/overview')->assertJsonCount(2, 'data.projects');
    });

    it('smettendo di seguire un repository lo toglie dal progetto condiviso e tiene i progetti con task', function () {
        $this->patchJson("/api/v1/repositories/{$this->ops->id}", ['project_id' => $this->public->project_id, 'role_id' => deployRole()->id]);
        $this->patchJson("/api/v1/repositories/{$this->ops->id}", ['is_followed' => false])->assertOk();
        expect($this->ops->fresh()->project_id)->toBeNull()->and($this->public->fresh()->project_id)->not->toBeNull();

        Task::factory()->for($this->public->project)->create();
        $this->patchJson("/api/v1/repositories/{$this->public->id}", ['is_followed' => false])->assertOk();
        expect($this->public->fresh()->project_id)->not->toBeNull();
        $this->getJson('/api/v1/projects')->assertJsonCount(0, 'data');
    });
});
