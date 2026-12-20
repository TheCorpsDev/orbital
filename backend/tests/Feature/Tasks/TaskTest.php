<?php

use App\Models\Task;
use App\Models\User;
use App\Models\Group;
use App\Models\Issue;
use App\Enums\CiStatus;
use App\Enums\TaskStatus;
use App\Models\Repository;
use App\Models\BoardColumn;
use App\Models\PullRequest;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Sanctum::actingAs(User::factory()->create());
    $this->withHeader('Accept-Language', 'it');
    $this->repo = Repository::factory()->followed()->create(['name' => 'hubshop']);
});

it('crea un task da una PR Dependabot con checklist e attività', function () {
    $pr = PullRequest::factory()->for($this->repo)->dependabot()->create(['number' => 139]);

    $this->postJson('/api/v1/tasks', [
        'project_id' => $this->repo->project_id,
        'title' => 'Aggiornare Tailwind a v4 a mano',
        'priority' => 'high',
        'pull_request_id' => $pr->id,
        'checklist' => ['Leggere la guida', 'Mergiare la PR #139'],
    ])->assertCreated()
        ->assertJsonPath('data.priority', 'high')
        ->assertJsonPath('data.pull_request.number', 139)
        ->assertJsonCount(2, 'data.checklist')
        ->assertJsonPath('data.activities.0.text', 'Creato da Dependabot PR #139');
});

it('rifiuta un collegamento a una PR di un altro progetto', function () {
    $foreign = PullRequest::factory()->create();

    $this->postJson('/api/v1/tasks', [
        'project_id' => $this->repo->project_id,
        'title' => 'X',
        'pull_request_id' => $foreign->id,
    ])->assertUnprocessable()->assertJsonValidationErrors('link');
});

it('valida i campi del task', function () {
    $this->postJson('/api/v1/tasks', ['title' => '', 'priority' => 'urgente'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['project_id', 'title', 'priority']);
});

it('registra in cronologia stato e priorità', function () {
    $task = Task::factory()->for($this->repo->project)->create();

    $this->patchJson("/api/v1/tasks/{$task->id}", ['status' => 'in_progress', 'priority' => 'high'])
        ->assertOk()
        ->assertJsonPath('data.activities.0.text', 'Spostato in In corso')
        ->assertJsonPath('data.activities.1.text', 'Priorità cambiata in Alta')
        ->assertJsonCount(2, 'data.activities');
});

it('collegare una issue toglie la PR collegata', function () {
    $pr = PullRequest::factory()->for($this->repo)->create();
    $issue = Issue::factory()->for($this->repo)->create();
    $task = Task::factory()->for($this->repo->project)->create(['pull_request_id' => $pr->id]);

    $this->patchJson("/api/v1/tasks/{$task->id}", ['issue_id' => $issue->id])
        ->assertOk()
        ->assertJsonPath('data.pull_request', null)
        ->assertJsonPath('data.issue.id', $issue->id);
});

it('elenca i task con stato e CI della PR collegata', function () {
    $pr = PullRequest::factory()->for($this->repo)->create(['number' => 142, 'ci_status' => CiStatus::Failure]);
    Task::factory()->for($this->repo->project)->create(['pull_request_id' => $pr->id]);

    $this->getJson('/api/v1/tasks')
        ->assertOk()
        ->assertJsonPath('data.0.pull_request.number', 142)
        ->assertJsonPath('data.0.pull_request.state', 'open')
        ->assertJsonPath('data.0.pull_request.ci_status', 'failure');
});

it('sposta un task in un\'altra colonna nella posizione voluta', function () {
    $a = Task::factory()->for($this->repo->project)->create(['status' => TaskStatus::InProgress, 'position' => 0]);
    $b = Task::factory()->for($this->repo->project)->create(['status' => TaskStatus::InProgress, 'position' => 1]);
    $moving = Task::factory()->for($this->repo->project)->create(['status' => TaskStatus::Todo]);

    $column = BoardColumn::whereNull('project_id')->where('category', 'in_progress')->value('id');
    $this->postJson("/api/v1/tasks/{$moving->id}/move", ['board_column_id' => $column, 'position' => 1])->assertOk();

    expect([$a->fresh()->position, $moving->fresh()->position, $b->fresh()->position])->toBe([0, 1, 2])
        ->and($moving->fresh()->status)->toBe(TaskStatus::InProgress);
});

it('ordina per priorità solo la colonna Da fare della board', function () {
    $make = fn (string $title, TaskStatus $status, string $priority, int $position) => Task::factory()->for($this->repo->project)
        ->create(['title' => $title, 'status' => $status, 'priority' => $priority, 'position' => $position]);
    $make('Bassa', TaskStatus::Todo, 'low', 0);
    $make('Media', TaskStatus::Todo, 'medium', 1);
    $make('Alta 1', TaskStatus::Todo, 'high', 2);
    $make('Alta 2', TaskStatus::Todo, 'high', 3);
    $make('Corso bassa', TaskStatus::InProgress, 'low', 0);
    $make('Corso alta', TaskStatus::InProgress, 'high', 1);

    $columns = collect($this->getJson("/api/v1/tasks/board?project_ids[]={$this->repo->project_id}")->assertOk()->json('data'))->keyBy('category');

    expect(collect($columns['todo']['tasks'])->pluck('title')->all())->toBe(['Alta 1', 'Alta 2', 'Media', 'Bassa'])
        ->and(collect($columns['in_progress']['tasks'])->pluck('title')->all())->toBe(['Corso bassa', 'Corso alta']);
});

it('segna completato un task spostato in Fatto', function () {
    $task = Task::factory()->for($this->repo->project)->create();

    $done = BoardColumn::whereNull('project_id')->where('category', 'done')->value('id');
    $this->postJson("/api/v1/tasks/{$task->id}/move", ['board_column_id' => $done, 'position' => 0])->assertOk();

    expect($task->fresh()->completed_at)->not->toBeNull();
});

it('gestisce la checklist e raggruppa le spunte del giorno', function () {
    $task = Task::factory()->for($this->repo->project)->create();

    $this->postJson("/api/v1/tasks/{$task->id}/checklist", ['text' => 'Uno'])->assertCreated();
    $this->postJson("/api/v1/tasks/{$task->id}/checklist", ['text' => 'Due'])->assertCreated();
    [$one, $two] = $task->checklist()->get()->all();

    $this->patchJson("/api/v1/tasks/{$task->id}/checklist/{$one->id}", ['done' => true])->assertOk();
    $this->patchJson("/api/v1/tasks/{$task->id}/checklist/{$two->id}", ['done' => true])
        ->assertJsonPath('data.checklist_done', 2)
        ->assertJsonPath('data.activities.0.text', '2 voci della checklist completate');

    $this->deleteJson("/api/v1/tasks/{$task->id}/checklist/{$one->id}")->assertJsonPath('data.checklist_total', 1);
});

it('filtra i task per insieme e priorità', function () {
    $group = Group::factory()->create();
    $this->repo->project->groups()->attach($group);
    Task::factory()->for($this->repo->project)->create(['priority' => 'high']);
    Task::factory()->create(['priority' => 'low']);

    $this->getJson("/api/v1/tasks?group_id={$group->id}")->assertJsonCount(1, 'data');
    $this->getJson('/api/v1/tasks?priority=low')->assertJsonCount(1, 'data');
});

it('elimina un task', function () {
    $task = Task::factory()->for($this->repo->project)->create();

    $this->deleteJson("/api/v1/tasks/{$task->id}")->assertOk();

    expect(Task::count())->toBe(0);
});

it('mostra nelle issue il task collegato e filtra quelle senza task', function () {
    $linked = Issue::factory()->for($this->repo)->create();
    Issue::factory()->for($this->repo)->create();
    Task::factory()->for($this->repo->project)->create(['issue_id' => $linked->id, 'title' => 'Sistemare orari']);

    $this->getJson('/api/v1/issues?linked=0')->assertJsonCount(1, 'data');
    $this->getJson('/api/v1/issues?linked=1')->assertJsonPath('data.0.task.title', 'Sistemare orari');
});

it('conta i task in corso nella Panoramica', function () {
    Task::factory()->for($this->repo->project)->create(['status' => TaskStatus::InProgress]);
    Task::factory()->for($this->repo->project)->create(['status' => TaskStatus::Done]);

    $this->getJson('/api/v1/overview')->assertJsonPath('data.kpis.tasks_in_progress', 1);
});

it('crea i task di tipo fix per impostazione predefinita e permette di scegliere feature', function () {
    $project = $this->repo->project_id;

    $this->postJson('/api/v1/tasks', ['project_id' => $project, 'title' => 'Correggere'])->assertCreated()->assertJsonPath('data.type', 'fix');
    $id = $this->postJson('/api/v1/tasks', ['project_id' => $project, 'title' => 'Nuova cosa', 'type' => 'feature'])->assertCreated()->assertJsonPath('data.type', 'feature')->json('data.id');

    $this->patchJson("/api/v1/tasks/{$id}", ['type' => 'fix'])->assertOk()->assertJsonPath('data.type', 'fix');
    $this->postJson('/api/v1/tasks', ['project_id' => $project, 'title' => 'X', 'type' => 'altro'])->assertUnprocessable()->assertJsonValidationErrors('type');
});

it('modifica il testo delle voci e riordina la checklist', function () {
    $task = Task::factory()->for($this->repo->project)->create();
    foreach (['Uno', 'Due', 'Tre'] as $text) {
        $this->postJson("/api/v1/tasks/{$task->id}/checklist", ['text' => $text])->assertCreated();
    }
    [$one, $two, $three] = $task->checklist()->get()->all();

    $this->patchJson("/api/v1/tasks/{$task->id}/checklist/{$two->id}", ['text' => 'Due modificato'])->assertOk()->assertJsonPath('data.checklist.1.text', 'Due modificato');

    $this->putJson("/api/v1/tasks/{$task->id}/checklist/order", ['item_ids' => [$three->id, $one->id, $two->id]])
        ->assertOk()
        ->assertJsonPath('data.checklist.0.text', 'Tre')
        ->assertJsonPath('data.checklist.2.text', 'Due modificato');

    $this->putJson("/api/v1/tasks/{$task->id}/checklist/order", ['item_ids' => [$one->id]])->assertUnprocessable()->assertJsonValidationErrors('item_ids');
});

it('filtra la board e l\'elenco con scelte multiple (progetti, priorità, tipo, stato, tag)', function () {
    $other = Repository::factory()->followed()->create(['name' => 'altro']);
    $tag = Group::factory()->create();
    $this->repo->project->groups()->attach($tag);

    Task::factory()->for($this->repo->project)->create(['title' => 'A', 'priority' => 'high', 'type' => 'fix']);
    Task::factory()->for($this->repo->project)->create(['title' => 'B', 'priority' => 'low', 'type' => 'feature']);
    Task::factory()->for($other->project)->create(['title' => 'C', 'priority' => 'high', 'type' => 'feature']);

    $titles = fn ($response) => collect($response->json('data'))->pluck('title')->sort()->values()->all();

    expect($titles($this->getJson('/api/v1/tasks?priorities[]=high')))->toBe(['A', 'C'])
        ->and($titles($this->getJson('/api/v1/tasks?types[]=feature&priorities[]=high')))->toBe(['C'])
        ->and($titles($this->getJson("/api/v1/tasks?project_ids[]={$this->repo->project_id}&project_ids[]={$other->project_id}")))->toBe(['A', 'B', 'C'])
        ->and($titles($this->getJson("/api/v1/tasks?group_ids[]={$tag->id}")))->toBe(['A', 'B']);

    $board = $this->getJson("/api/v1/tasks/board?project_ids[]={$this->repo->project_id}&project_ids[]={$other->project_id}&types[]=fix")->assertOk();
    expect(collect($board->json('data'))->sum('total'))->toBe(1);
    $this->getJson('/api/v1/tasks/board?priorities[]=urgente')->assertUnprocessable();
});
