<?php

use App\Models\User;
use App\Models\Issue;
use App\Models\Project;
use App\Enums\UpdateType;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use Laravel\Sanctum\Sanctum;
use App\Models\RepositoryRole;
use Illuminate\Support\Facades\DB;

/**
 * Crea progetti con due repository ciascuno, ognuno con ruolo, PR, issue ed esecuzioni.
 *
 * @param int $projects Numero di progetti.
 *
 * @return void
 */
function seedProjects(int $projects): void
{
    $roleId = RepositoryRole::query()->firstOrFail()->id;

    foreach (Repository::factory()->followed()->count($projects)->create(['project_role_id' => $roleId]) as $main) {
        $second = Repository::factory()->followed()->create(['project_id' => $main->project_id, 'project_role_id' => $roleId]);

        foreach ([$main, $second] as $repository) {
            PullRequest::factory()->for($repository)->dependabot(UpdateType::Patch)->create();
            Issue::factory()->for($repository)->create();
            WorkflowRun::factory()->for($repository)->failed()->create(['workflow_name' => 'tests.yml']);
            WorkflowRun::factory()->for($repository)->create(['workflow_name' => 'deploy.yml']);
        }
    }
}

/**
 * Numero di query eseguite da una richiesta GET.
 *
 * @param string $url Indirizzo da chiamare.
 *
 * @return int
 */
function queriesFor(string $url): int
{
    DB::flushQueryLog();
    DB::enableQueryLog();
    test()->getJson($url)->assertOk();

    return count(DB::getQueryLog());
}

it('non fa più query quando i progetti aumentano', function (string $url) {
    Sanctum::actingAs(User::factory()->create());
    seedProjects(2);
    $few = queriesFor($url);
    seedProjects(6);

    expect(queriesFor($url))->toBe($few);
})->with(['/api/v1/overview', '/api/v1/runs', '/api/v1/runs/health', '/api/v1/pull-requests', '/api/v1/issues', '/api/v1/projects']);

it('gli elenchi di PR e issue non leggono i testi', function (string $url) {
    Sanctum::actingAs(User::factory()->create());
    seedProjects(1);
    DB::enableQueryLog();
    $this->getJson($url)->assertOk()->assertJsonPath('data.0.repository.project.name', Project::query()->first()->name);

    $selects = array_filter(array_column(DB::getQueryLog(), 'query'), fn (string $sql): bool => (bool) preg_match('/^select .* from "(pull_requests|issues)"/', $sql));

    expect($selects)->not->toBeEmpty()
        ->and(array_filter($selects, fn (string $sql): bool => str_starts_with($sql, 'select *') || str_contains($sql, '"body"')))->toBe([]);
})->with(['/api/v1/pull-requests', '/api/v1/issues']);
