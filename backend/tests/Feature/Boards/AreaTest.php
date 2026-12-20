<?php

use App\Models\Area;
use App\Models\Task;
use App\Models\User;
use App\Enums\TaskStatus;
use App\Models\Repository;
use App\Models\BoardColumn;
use App\Models\PullRequest;
use Laravel\Sanctum\Sanctum;

/**
 * Colonna della board generale con un certo significato.
 */
function plainColumn(string $category): BoardColumn
{
    return BoardColumn::whereNull('project_id')->whereNull('area_id')->where('category', $category)->firstOrFail();
}

beforeEach(function () {
    Sanctum::actingAs(User::factory()->create());
    $this->withHeader('Accept-Language', 'it');
    $this->repo = Repository::factory()->followed()->create(['name' => 'hubshop']);
});

it('crea, rinomina, colora ed elimina un\'area', function () {
    $this->postJson('/api/v1/boards/areas', ['name' => '  VPS  ', 'color' => 'teal'])
        ->assertOk()
        ->assertJsonPath('message', 'Area creata.')
        ->assertJsonPath('data.areas.1.name', 'VPS')
        ->assertJsonPath('data.areas.1.color', 'teal')
        ->assertJsonPath('data.areas.1.own_columns', false);
    $area = Area::where('is_default', false)->firstOrFail();

    $this->patchJson("/api/v1/boards/areas/{$area->id}", ['name' => 'Server', 'color' => null])
        ->assertOk()
        ->assertJsonPath('data.areas.1.name', 'Server')
        ->assertJsonPath('data.areas.1.color', null);

    Task::factory()->create(['project_id' => null, 'area_id' => $area->id]);
    $this->deleteJson("/api/v1/boards/areas/{$area->id}")->assertOk()->assertJsonCount(1, 'data.areas');
    expect(Task::count())->toBe(0);
});

it('valida il nome dell\'area', function () {
    $this->postJson('/api/v1/boards/areas', ['name' => ''])->assertUnprocessable();
    $this->postJson('/api/v1/boards/areas', ['name' => str_repeat('a', 61)])->assertUnprocessable();
    $this->postJson('/api/v1/boards/areas', ['name' => 'VPS', 'color' => 'arcobaleno'])->assertUnprocessable();
});

it('crea un task in un\'area nella colonna generale e senza progetto', function () {
    $area = Area::create(['name' => 'VPS']);

    $this->postJson('/api/v1/tasks', ['area_id' => $area->id, 'title' => 'Montare Uptime Kuma'])
        ->assertCreated()
        ->assertJsonPath('data.repository', null)
        ->assertJsonPath('data.area.name', 'VPS')
        ->assertJsonPath('data.board_column_id', plainColumn('todo')->id);
});

it('vuole un progetto oppure un\'area, e niente collegamenti per le aree', function () {
    $area = Area::create(['name' => 'VPS']);
    $pr = PullRequest::factory()->for($this->repo)->create();

    $this->postJson('/api/v1/tasks', ['title' => 'Senza niente'])->assertUnprocessable();
    $this->postJson('/api/v1/tasks', ['title' => 'Entrambi', 'project_id' => $this->repo->project_id, 'area_id' => $area->id])->assertUnprocessable();
    $this->postJson('/api/v1/tasks', ['title' => 'Con PR', 'area_id' => $area->id, 'pull_request_id' => $pr->id])->assertUnprocessable();
});

it('sposta un task da un progetto a un\'area togliendo i collegamenti, e ritorno', function () {
    $area = Area::create(['name' => 'VPS']);
    $pr = PullRequest::factory()->for($this->repo)->create();
    $task = Task::factory()->for($this->repo->project)->create(['pull_request_id' => $pr->id]);

    $this->patchJson("/api/v1/tasks/{$task->id}", ['area_id' => $area->id])
        ->assertOk()
        ->assertJsonPath('data.area.id', $area->id)
        ->assertJsonPath('data.repository', null)
        ->assertJsonPath('data.pull_request', null);

    $this->patchJson("/api/v1/tasks/{$task->id}", ['project_id' => $this->repo->project_id])
        ->assertOk()
        ->assertJsonPath('data.area', null)
        ->assertJsonPath('data.project.id', $this->repo->id);
});

it('mostra i task dell\'area sulla sua board e su quella generale', function () {
    $area = Area::create(['name' => 'VPS']);
    Task::factory()->create(['project_id' => null, 'area_id' => $area->id, 'board_column_id' => plainColumn('todo')->id, 'title' => 'Certificato']);
    Task::factory()->for($this->repo->project)->create(['board_column_id' => plainColumn('todo')->id, 'title' => 'Login']);

    $this->getJson("/api/v1/tasks/board?area_id={$area->id}")
        ->assertOk()
        ->assertJsonPath('data.0.total', 1)
        ->assertJsonPath('data.0.tasks.0.title', 'Certificato');
    $this->getJson('/api/v1/tasks/board')->assertJsonPath('data.0.total', 2);
    $this->getJson("/api/v1/tasks?area_id={$area->id}")->assertJsonCount(1, 'data');
    $this->getJson('/api/v1/search?q=Certif')->assertJsonPath('data.tasks.0.meta', 'VPS · Da fare');
});

it('dà all\'area colonne proprie e la riporta a quelle generali', function () {
    $area = Area::create(['name' => 'VPS']);
    $task = Task::factory()->create(['project_id' => null, 'area_id' => $area->id, 'board_column_id' => plainColumn('in_progress')->id, 'status' => TaskStatus::InProgress]);

    $this->postJson("/api/v1/boards/areas/{$area->id}/customize")->assertOk()->assertJsonPath('data.areas.1.own_columns', true);
    $own = BoardColumn::where('area_id', $area->id)->where('category', 'in_progress')->firstOrFail();
    expect($task->fresh()->board_column_id)->toBe($own->id);

    $this->postJson('/api/v1/boards/columns', ['area_id' => $area->id, 'name' => 'In attesa', 'category' => 'review'])
        ->assertOk()
        ->assertJsonCount(5, 'data.areas.1.columns');
    $this->assertDatabaseCount('board_columns', 4 + 5);

    $this->deleteJson("/api/v1/boards/areas/{$area->id}/customize")->assertOk()->assertJsonPath('data.areas.1.own_columns', false);
    expect($task->fresh()->board_column_id)->toBe(plainColumn('in_progress')->id);
});

it('rinomina l\'area dalla board', function () {
    $area = Area::create(['name' => 'VPS']);

    $this->patchJson('/api/v1/boards/name', ['area_id' => $area->id, 'name' => 'Server'])->assertOk();
    expect($area->fresh()->name)->toBe('Server');
});

describe('task per più progetti', function () {
    beforeEach(function () {
        $this->other = Repository::factory()->followed()->create(['name' => 'portfolio']);
        $this->third = Repository::factory()->followed()->create(['name' => 'worth-split']);
    });

    it('crea una copia per progetto unite in un gruppo', function () {
        $ids = [$this->repo->project_id, $this->other->project_id, $this->third->project_id];

        $this->postJson('/api/v1/tasks', [
            'project_ids' => $ids,
            'title' => 'Attivare la skill di sicurezza di Cloudflare',
            'priority' => 'high',
            'checklist' => ['Lanciare la skill', 'Sistemare le segnalazioni'],
        ])
            ->assertCreated()
            ->assertJsonPath('message', '3 task creati, uno per progetto.')
            ->assertJsonPath('data.group.total', 3)
            ->assertJsonPath('data.group.index', 1)
            ->assertJsonCount(3, 'data.group_tasks');

        $tasks = Task::with('checklist')->orderBy('id')->get();
        expect($tasks)->toHaveCount(3)
            ->and($tasks->pluck('project_id')->all())->toBe($ids)
            ->and($tasks->pluck('task_group_id')->unique())->toHaveCount(1)
            ->and($tasks->every(fn (Task $t) => $t->checklist->count() === 2))->toBeTrue();
    });

    it('rifiuta un solo progetto, collegamenti e aree nel gruppo', function () {
        $area = Area::create(['name' => 'VPS']);
        $pr = PullRequest::factory()->for($this->repo)->create();

        $this->postJson('/api/v1/tasks', ['project_ids' => [$this->repo->project_id], 'title' => 'Uno solo'])->assertUnprocessable();
        $this->postJson('/api/v1/tasks', ['project_ids' => [$this->repo->project_id, $this->other->project_id], 'title' => 'Con PR', 'pull_request_id' => $pr->id])->assertUnprocessable();
        $this->postJson('/api/v1/tasks', ['project_ids' => [$this->repo->project_id, $this->other->project_id], 'title' => 'Con area', 'area_id' => $area->id])->assertUnprocessable();
    });

    it('mostra l\'avanzamento e applica il titolo a tutte le copie solo se richiesto', function () {
        $this->postJson('/api/v1/tasks', ['project_ids' => [$this->repo->project_id, $this->other->project_id, $this->third->project_id], 'title' => 'Skill Cloudflare'])->assertCreated();
        [$first, $second] = Task::orderBy('id')->get()->all();
        $done = plainColumn('done');

        $this->postJson("/api/v1/tasks/{$second->id}/move", ['board_column_id' => $done->id, 'position' => 0])->assertOk();
        $this->getJson("/api/v1/tasks/{$first->id}")
            ->assertJsonPath('data.group.done', 1)
            ->assertJsonPath('data.group_tasks.1.status', 'done');

        $this->patchJson("/api/v1/tasks/{$first->id}", ['title' => 'Solo qui'])->assertOk();
        expect($second->fresh()->title)->toBe('Skill Cloudflare');

        $this->patchJson("/api/v1/tasks/{$first->id}", ['title' => 'Skill di sicurezza Cloudflare', 'priority' => 'low', 'apply_to_group' => true])->assertOk();
        expect(Task::where('title', 'Skill di sicurezza Cloudflare')->count())->toBe(3)
            ->and($second->fresh()->priority->value)->toBe('low')
            ->and($second->fresh()->status)->toBe(TaskStatus::Done);

        $this->getJson('/api/v1/tasks/board')->assertJsonPath('data.0.tasks.0.group.total', 3);
    });
});

it('ha un\'area generica «Idee e attività» che non si può eliminare', function () {
    $default = Area::where('is_default', true)->firstOrFail();

    $this->getJson('/api/v1/boards')->assertOk()->assertJsonPath('data.areas.0.is_default', true)->assertJsonPath('data.areas.0.name', 'Idee e attività');
    $this->deleteJson("/api/v1/boards/areas/{$default->id}")->assertUnprocessable()->assertJsonValidationErrors('area');
    $this->patchJson("/api/v1/boards/areas/{$default->id}", ['name' => 'Appunti'])->assertOk();
    expect(Area::find($default->id)->name)->toBe('Appunti');
});
