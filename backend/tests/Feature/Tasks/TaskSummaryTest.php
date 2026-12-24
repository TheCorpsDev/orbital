<?php

use App\Models\Task;
use App\Models\User;
use App\Enums\TaskStatus;
use App\Models\Repository;
use App\Enums\TaskPriority;
use App\Support\Pagination;
use Laravel\Sanctum\Sanctum;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $this->repo = Repository::factory()->followed()->create(['name' => 'hubshop']);
});

/**
 * Id dei task di una parte della risposta.
 *
 * @param array<int, array<string, mixed>> $tasks Task della risposta.
 *
 * @return list<int>
 */
function taskIds(array $tasks): array
{
    return array_column($tasks, 'id');
}

it('richiede l\'accesso', function (string $url) {
    $this->getJson($url)->assertUnauthorized();
})->with(['/api/v1/tasks/summary', '/api/v1/tasks']);

it('senza task restituisce tutti gli stati a zero', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->getJson('/api/v1/tasks/summary')->assertOk()
        ->assertJsonPath('data.counts', ['todo' => 0, 'in_progress' => 0, 'review' => 0, 'done' => 0, 'released' => 0])
        ->assertJsonPath('data.tasks.todo', [])
        ->assertJsonPath('data.next', []);
});

it('conta tutti i task anche quando ne restituisce solo una parte', function () {
    Sanctum::actingAs(User::factory()->create());
    $many = Pagination::TASK_SUMMARY_ROWS + 5;
    Task::factory()->for($this->repo->project)->count($many)->sequence(fn ($s) => ['position' => $many - $s->index])->create();
    Task::factory()->for($this->repo->project)->count(3)->create(['status' => TaskStatus::Done]);
    Task::factory()->for($this->repo->project)->create(['status' => TaskStatus::InProgress, 'title' => 'In corso']);

    $data = $this->getJson('/api/v1/tasks/summary')->assertOk()
        ->assertJsonPath('data.counts', ['todo' => $many, 'in_progress' => 1, 'review' => 0, 'done' => 3, 'released' => 0])
        ->assertJsonCount(Pagination::TASK_SUMMARY_ROWS, 'data.tasks.todo')
        ->assertJsonCount(3, 'data.tasks.done')
        ->assertJsonPath('data.tasks.in_progress.0.title', 'In corso')
        ->assertJsonPath('data.tasks.in_progress.0.project.name', $this->repo->project->name)
        ->json('data');

    expect(taskIds($data['tasks']['todo']))->toBe(Task::where('status', TaskStatus::Todo)->orderBy('position')->limit(Pagination::TASK_SUMMARY_ROWS)->pluck('id')->all());
});

it('propone per primi i task più urgenti, anche se sono in fondo alla colonna', function () {
    Sanctum::actingAs(User::factory()->create());
    $task = fn (TaskPriority $priority, int $position): int => Task::factory()->for($this->repo->project)->create(['priority' => $priority, 'position' => $position])->id;
    foreach (range(1, Pagination::TASK_SUMMARY_ROWS) as $position) {
        $task(TaskPriority::Low, $position);
    }
    $medium = $task(TaskPriority::Medium, 90);
    $lastHigh = $task(TaskPriority::High, 100);
    $firstHigh = $task(TaskPriority::High, 99);

    $data = $this->getJson('/api/v1/tasks/summary')->assertOk()->json('data');

    expect(array_slice(taskIds($data['next']), 0, 3))->toBe([$firstHigh, $lastHigh, $medium])
        ->and($data['next'])->toHaveCount(Pagination::TASK_SUMMARY_ROWS);
});

it('non fa più query quando i task aumentano', function () {
    Sanctum::actingAs(User::factory()->create());
    $queries = function (): int {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->getJson('/api/v1/tasks/summary')->assertOk();

        return count(DB::getQueryLog());
    };
    Task::factory()->for($this->repo->project)->count(2)->create();
    $few = $queries();
    Task::factory()->count(20)->create();

    expect($queries())->toBe($few);
});

it('limita l\'elenco dei task anche senza limite nella richiesta e lo scorre a pagine', function () {
    Sanctum::actingAs(User::factory()->create());
    Task::factory()->for($this->repo->project)->count(Pagination::LIST_MAX + 2)->sequence(fn ($s) => ['position' => $s->index])->create();

    $first = $this->getJson('/api/v1/tasks')->assertOk()->assertJsonCount(Pagination::LIST_MAX, 'data')->json('data');
    $rest = $this->getJson('/api/v1/tasks?offset=' . Pagination::LIST_MAX)->assertOk()->assertJsonCount(2, 'data')->json('data');

    expect(array_intersect(taskIds($first), taskIds($rest)))->toBe([]);
});

it('conta i task aperti di ogni progetto nella Panoramica', function () {
    Sanctum::actingAs(User::factory()->create());
    $empty = Repository::factory()->followed()->create(['name' => 'vuoto']);
    foreach ([TaskStatus::Todo, TaskStatus::InProgress, TaskStatus::Review, TaskStatus::Done, TaskStatus::Released] as $status) {
        Task::factory()->for($this->repo->project)->create(['status' => $status]);
    }

    $open = collect($this->getJson('/api/v1/overview')->assertOk()->json('data.projects'))->pluck('open_tasks', 'id');

    expect($open[$this->repo->project_id])->toBe(3)->and($open[$empty->project_id])->toBe(0);
});
