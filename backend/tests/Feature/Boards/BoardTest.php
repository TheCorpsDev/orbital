<?php

use App\Models\Area;
use App\Models\Task;
use App\Models\User;
use App\Enums\TaskStatus;
use App\Models\Repository;
use App\Models\BoardColumn;
use Laravel\Sanctum\Sanctum;

/**
 * Colonna generale con un certo significato.
 *
 * @param string $category Significato.
 *
 * @return BoardColumn
 */
function generalColumn(string $category): BoardColumn
{
    return BoardColumn::whereNull('project_id')->where('category', $category)->firstOrFail();
}

beforeEach(function () {
    Sanctum::actingAs(User::factory()->create());
    $this->withHeader('Accept-Language', 'it');
    $this->repo = Repository::factory()->followed()->create(['name' => 'hubshop']);
});

it('parte con le quattro colonne generali e i progetti che le ereditano', function () {
    $this->getJson('/api/v1/boards')
        ->assertOk()
        ->assertJsonPath('data.general.name', 'Board')
        ->assertJsonCount(4, 'data.general.columns')
        ->assertJsonPath('data.general.columns.2.name', 'In revisione')
        ->assertJsonPath('data.general.inheriting_projects', 1)
        ->assertJsonPath('data.projects.0.own_columns', false);
});

it('aggiunge, rinomina, cambia significato e riordina le colonne generali', function () {
    $this->postJson('/api/v1/boards/columns', ['name' => 'QA', 'category' => 'review'])->assertOk()->assertJsonCount(5, 'data.general.columns');
    $qa = BoardColumn::where('name', 'QA')->firstOrFail();
    $task = Task::factory()->for($this->repo->project)->create(['board_column_id' => $qa->id, 'status' => TaskStatus::Review]);

    $this->patchJson("/api/v1/boards/columns/{$qa->id}", ['name' => 'Collaudo', 'category' => 'done'])->assertOk();
    expect($task->fresh()->status)->toBe(TaskStatus::Done)->and($task->fresh()->completed_at)->not->toBeNull();

    $ids = BoardColumn::whereNull('project_id')->orderByDesc('position')->pluck('id')->all();
    $this->putJson('/api/v1/boards/columns/order', ['column_ids' => $ids])->assertOk()->assertJsonPath('data.general.columns.0.name', 'Collaudo');
    $this->putJson('/api/v1/boards/columns/order', ['column_ids' => [$ids[0]]])->assertUnprocessable();
});

it('elimina una colonna spostando i task nella destinazione scelta', function () {
    $review = generalColumn('review');
    $task = Task::factory()->for($this->repo->project)->create(['status' => TaskStatus::Review]);

    $this->deleteJson("/api/v1/boards/columns/{$review->id}", ['move_to' => $review->id])->assertUnprocessable();
    $this->deleteJson("/api/v1/boards/columns/{$review->id}", ['move_to' => generalColumn('in_progress')->id])->assertOk()->assertJsonCount(3, 'data.general.columns');

    expect($task->fresh()->status)->toBe(TaskStatus::InProgress);
});

it('personalizza un progetto copiando le colonne e torna a quelle generali', function () {
    $task = Task::factory()->for($this->repo->project)->create(['status' => TaskStatus::Review]);

    $this->postJson('/api/v1/boards/columns', ['project_id' => $this->repo->project_id, 'name' => 'Staging', 'category' => 'review'])->assertUnprocessable();
    $this->postJson("/api/v1/boards/projects/{$this->repo->project_id}/customize")->assertOk()->assertJsonCount(4, 'data.projects.0.columns');
    $this->postJson("/api/v1/boards/projects/{$this->repo->project_id}/customize")->assertUnprocessable();

    $ownReview = BoardColumn::where('project_id', $this->repo->project_id)->where('category', 'review')->firstOrFail();
    expect($task->fresh()->board_column_id)->toBe($ownReview->id);

    $this->postJson('/api/v1/boards/columns', ['project_id' => $this->repo->project_id, 'name' => 'Staging', 'category' => 'review'])->assertOk();
    $this->patchJson('/api/v1/boards/name', ['project_id' => $this->repo->project_id, 'name' => 'Rilasci hubshop'])->assertJsonPath('data.projects.0.name', 'Rilasci hubshop');

    $this->deleteJson("/api/v1/boards/projects/{$this->repo->project_id}/customize")->assertOk()->assertJsonPath('data.projects.0.own_columns', false);
    expect($task->fresh()->board_column_id)->toBe(generalColumn('review')->id)
        ->and(BoardColumn::where('project_id', $this->repo->project_id)->count())->toBe(0);
});

it('sposta nella colonna con lo stesso significato quando la colonna è di un\'altra board', function () {
    $this->postJson("/api/v1/boards/projects/{$this->repo->project_id}/customize");
    $task = Task::factory()->for($this->repo->project)->create(['board_column_id' => BoardColumn::where('project_id', $this->repo->project_id)->where('category', 'todo')->value('id')]);

    // Trascinato nella vista "Tutti" sulla colonna generale "Fatto".
    $this->postJson("/api/v1/tasks/{$task->id}/move", ['board_column_id' => generalColumn('done')->id, 'position' => 0])->assertOk();

    $own = BoardColumn::where('project_id', $this->repo->project_id)->where('category', 'done')->value('id');
    expect($task->fresh()->board_column_id)->toBe($own)->and($task->fresh()->status)->toBe(TaskStatus::Done);
});

it('rifiuta lo spostamento in una colonna che la board del task non ha', function () {
    $area = Area::where('is_default', true)->firstOrFail();
    $this->postJson("/api/v1/boards/areas/{$area->id}/customize")->assertOk();
    $own = fn (string $category) => BoardColumn::where('area_id', $area->id)->where('category', $category)->value('id');
    $this->deleteJson("/api/v1/boards/columns/{$own('in_progress')}", ['move_to' => $own('todo')])->assertOk();
    $task = Task::factory()->create(['project_id' => null, 'area_id' => $area->id, 'board_column_id' => $own('todo'), 'status' => TaskStatus::Todo]);

    // L'area non ha "In Progress": prima il task finiva in silenzio nella prima colonna dell'area.
    $this->postJson("/api/v1/tasks/{$task->id}/move", ['board_column_id' => generalColumn('in_progress')->id, 'position' => 0])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['board_column_id']);
    expect($task->fresh()->board_column_id)->toBe($own('todo'))->and($task->fresh()->status)->toBe(TaskStatus::Todo);

    $this->postJson("/api/v1/tasks/{$task->id}/move", ['board_column_id' => generalColumn('done')->id, 'position' => 0])->assertOk();
    expect($task->fresh()->board_column_id)->toBe($own('done'));
});

it('riordina nella board generale tenendo la colonna del task e l\'ordine tra board diverse', function () {
    $area = Area::where('is_default', true)->firstOrFail();
    $this->postJson("/api/v1/boards/areas/{$area->id}/customize")->assertOk();
    $this->postJson('/api/v1/boards/columns', ['area_id' => $area->id, 'name' => 'Idee', 'category' => 'in_progress'])->assertOk();
    $second = BoardColumn::where('area_id', $area->id)->where('name', 'Idee')->value('id');
    $general = generalColumn('in_progress')->id;

    $make = fn (string $title, int $position) => Task::factory()->for($this->repo->project)
        ->create(['title' => $title, 'status' => TaskStatus::InProgress, 'board_column_id' => $general, 'position' => $position]);
    [$a, $b, $c] = [$make('A', 0), $make('B', 1), $make('C', 2)];
    $idea = Task::factory()->create(['title' => 'Idea', 'project_id' => null, 'area_id' => $area->id, 'board_column_id' => $second, 'status' => TaskStatus::InProgress, 'position' => 3]);
    $titles = fn () => collect($this->getJson('/api/v1/tasks/board')->json('data.1.tasks'))->pluck('title')->all();

    $this->postJson("/api/v1/tasks/{$idea->id}/move", ['board_column_id' => $general, 'position' => 1, 'before_id' => $b->id])->assertOk();

    expect($titles())->toBe(['A', 'Idea', 'B', 'C'])->and($idea->fresh()->board_column_id)->toBe($second);

    // Colonna filtrata (si vedono solo A e C): C va sopra A anche se l'indice non dice dove sono gli altri.
    $this->postJson("/api/v1/tasks/{$c->id}/move", ['board_column_id' => $general, 'position' => 0, 'before_id' => $a->id])->assertOk();
    expect($titles())->toBe(['C', 'A', 'Idea', 'B']);

    $this->postJson("/api/v1/tasks/{$c->id}/move", ['board_column_id' => $general, 'position' => 3, 'after_id' => $b->id])->assertOk();
    expect($titles())->toBe(['A', 'Idea', 'B', 'C']);
});

it('crea i task nella colonna scelta o in quella del significato', function () {
    $this->postJson('/api/v1/tasks', ['project_id' => $this->repo->project_id, 'title' => 'A', 'status' => 'review'])
        ->assertCreated()->assertJsonPath('data.board_column_id', generalColumn('review')->id);

    $this->postJson('/api/v1/tasks', ['project_id' => $this->repo->project_id, 'title' => 'B', 'board_column_id' => generalColumn('done')->id])
        ->assertCreated()->assertJsonPath('data.status', 'done');
});

it('imposta e azzera il colore di una colonna', function () {
    $review = generalColumn('review');

    $this->patchJson("/api/v1/boards/columns/{$review->id}", ['color' => 'pink'])->assertOk()->assertJsonPath('data.general.columns.2.color', 'pink');
    $this->patchJson("/api/v1/boards/columns/{$review->id}", ['color' => 'fucsia'])->assertUnprocessable();
    $this->patchJson("/api/v1/boards/columns/{$review->id}", ['color' => null])->assertJsonPath('data.general.columns.2.color', null);
    $this->postJson('/api/v1/boards/columns', ['name' => 'Deployed', 'category' => 'done', 'color' => 'teal'])->assertJsonPath('data.general.columns.4.color', 'teal');
});

it('considera completati i task in una colonna Rilasciato', function () {
    $this->postJson('/api/v1/boards/columns', ['name' => 'Deployed', 'category' => 'released'])->assertOk();
    $deployed = BoardColumn::where('name', 'Deployed')->firstOrFail();
    $task = Task::factory()->for($this->repo->project)->create(['status' => TaskStatus::InProgress]);

    $this->postJson("/api/v1/tasks/{$task->id}/move", ['board_column_id' => $deployed->id, 'position' => 0])->assertOk();

    expect($task->fresh()->status)->toBe(TaskStatus::Released)->and($task->fresh()->completed_at)->not->toBeNull();
    $this->getJson('/api/v1/overview')->assertJsonPath('data.kpis.tasks_in_progress', 0);
});

it('restituisce la Kanban a pagine con il totale per colonna', function () {
    Task::factory()->for($this->repo->project)->count(25)->create();
    Task::factory()->for($this->repo->project)->count(3)->create(['status' => TaskStatus::InProgress]);
    $todo = generalColumn('todo');

    $this->getJson('/api/v1/tasks/board')
        ->assertOk()
        ->assertJsonPath('data.0.id', $todo->id)
        ->assertJsonPath('data.0.total', 25)
        ->assertJsonCount(20, 'data.0.tasks')
        ->assertJsonPath('data.1.total', 3);

    $this->getJson("/api/v1/tasks/board?limits[{$todo->id}]=40")->assertJsonCount(25, 'data.0.tasks');
    $this->getJson('/api/v1/tasks/board?per_column=5')->assertJsonCount(5, 'data.0.tasks');
});

it('mostra i task di un progetto personalizzato nella colonna generale con lo stesso significato', function () {
    $this->postJson("/api/v1/boards/projects/{$this->repo->project_id}/customize");
    $own = BoardColumn::where('project_id', $this->repo->project_id)->where('category', 'review')->firstOrFail();
    Task::factory()->for($this->repo->project)->create(['board_column_id' => $own->id, 'status' => TaskStatus::Review]);

    $this->getJson('/api/v1/tasks/board')->assertJsonPath('data.2.total', 1);
    $this->getJson("/api/v1/tasks/board?project_id={$this->repo->project_id}")->assertJsonPath('data.2.id', $own->id)->assertJsonPath('data.2.total', 1);
});

it('rinomina la board generale', function () {
    $this->patchJson('/api/v1/boards/name', ['name' => 'Lavori'])->assertOk()->assertJsonPath('data.general.name', 'Lavori');
    $this->patchJson('/api/v1/boards/name', ['name' => ''])->assertJsonPath('data.general.name', 'Board');
});
