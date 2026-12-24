<?php

use App\Models\Task;
use App\Models\User;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use Laravel\Sanctum\Sanctum;

it('cerca in progetti, PR e task escludendo i repository non seguiti', function () {
    Sanctum::actingAs(User::factory()->create());
    $repo = Repository::factory()->followed()->create(['name' => 'hubshop']);
    PullRequest::factory()->for($repo)->create(['title' => 'Bump tailwindcss from 3.4.14 to 4.0.0']);
    Task::factory()->for($repo->project)->create(['title' => 'Aggiornare Tailwind a v4']);
    PullRequest::factory()->for(Repository::factory()->create())->create(['title' => 'Bump tailwindcss nascosta']);
    $run = WorkflowRun::factory()->for($repo)->create(['display_title' => 'Aggiorna tailwind']);
    WorkflowRun::factory()->for(Repository::factory()->create())->create(['display_title' => 'Aggiorna tailwind nascosta']);

    $this->getJson('/api/v1/search?q=tailwind')
        ->assertOk()
        ->assertJsonCount(1, 'data.pull_requests')
        ->assertJsonCount(1, 'data.tasks')
        ->assertJsonCount(1, 'data.runs')
        ->assertJsonPath('data.runs.0.id', $run->id)
        ->assertJsonPath('data.tasks.0.url', '/board?task=' . Task::first()->id);

    $this->getJson('/api/v1/search?q=hub')->assertJsonPath('data.projects.0.title', 'hubshop');
    $this->getJson('/api/v1/search?q=h')->assertUnprocessable();
});
