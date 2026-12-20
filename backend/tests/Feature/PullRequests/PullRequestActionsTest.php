<?php

use App\Models\User;
use App\Enums\UpdateType;
use App\Models\Repository;
use App\Models\PullRequest;
use Laravel\Sanctum\Sanctum;
use App\Enums\PullRequestState;
use App\Models\GitHubInstallation;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    configureGitHubApp();
    Sanctum::actingAs(User::factory()->create());
    $installation = GitHubInstallation::factory()->create(['github_id' => 55]);
    $this->repo = Repository::factory()->followed()->for($installation, 'installation')->create(['full_name' => 'o/r']);
    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/pulls/*/merge' => Http::response(['merged' => true]),
        'api.github.com/repos/o/r/git/refs/*' => Http::response([], 204),
        'api.github.com/repos/o/r/issues/*/comments' => Http::response(['id' => 1, 'body' => 'ok', 'user' => ['login' => 'orbital[bot]']], 201),
        'api.github.com/repos/o/r/pulls/*' => Http::response(['state' => 'closed']),
        'api.github.com/graphql' => Http::response(['data' => []]),
    ]);
});

it('mergia una PR con il metodo del progetto ed elimina il branch', function () {
    $pr = PullRequest::factory()->for($this->repo)->dependabot()->create(['number' => 141, 'head_repo' => 'o/r']);

    $this->postJson("/api/v1/pull-requests/{$pr->id}/merge", ['delete_branch' => true])
        ->assertOk()->assertJsonPath('data.state', 'merged');

    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/pulls/141/merge') && $r['merge_method'] === 'squash' && $r['sha'] === $pr->head_sha);
    Http::assertSent(fn (Request $r) => $r->method() === 'DELETE' && str_contains($r->url(), '/git/refs/heads/'));
});

it('non elimina il branch di una PR da fork con lo stesso nome di un branch del repository', function () {
    $pr = PullRequest::factory()->for($this->repo)->create(['number' => 142, 'head_ref' => 'develop', 'head_repo' => 'intruso/r']);

    $this->postJson("/api/v1/pull-requests/{$pr->id}/merge", ['delete_branch' => true])->assertOk();

    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/pulls/142/merge'));
    Http::assertNotSent(fn (Request $r) => $r->method() === 'DELETE');
});

it('rifiuta il merge di una PR già chiusa o in bozza', function () {
    $closed = PullRequest::factory()->for($this->repo)->create(['state' => PullRequestState::Closed]);
    $draft = PullRequest::factory()->for($this->repo)->create(['is_draft' => true]);

    $this->postJson("/api/v1/pull-requests/{$closed->id}/merge")->assertUnprocessable();
    $this->postJson("/api/v1/pull-requests/{$draft->id}/merge")->assertUnprocessable();
});

it('mergia in blocco riportando gli esiti per PR', function () {
    $ok = PullRequest::factory()->for($this->repo)->dependabot()->create();
    $closed = PullRequest::factory()->for($this->repo)->create(['state' => PullRequestState::Closed]);

    $this->postJson('/api/v1/pull-requests/merge', ['ids' => [$ok->id, $closed->id]])
        ->assertOk()
        ->assertJsonPath('data.merged', 1)
        ->assertJsonPath('data.failed', 1)
        ->assertJsonPath('data.results.1.merged', false);
});

it('chiede il rebase a Dependabot con un commento', function () {
    $pr = PullRequest::factory()->for($this->repo)->dependabot()->create(['number' => 7]);

    $this->postJson('/api/v1/pull-requests/rebase', ['ids' => [$pr->id]])->assertOk();

    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/issues/7/comments') && ($r->data()['body'] ?? null) === '@dependabot rebase');
});

it('ignora una major con il comando Dependabot giusto', function () {
    $pr = PullRequest::factory()->for($this->repo)->dependabot(UpdateType::Major)->create(['number' => 9]);

    $this->postJson('/api/v1/pull-requests/ignore', ['ids' => [$pr->id]])->assertOk();

    Http::assertSent(fn (Request $r) => ($r->data()['body'] ?? null) === '@dependabot ignore this major version');
});

it('rifiuta "ignora versione" su una PR non di Dependabot', function () {
    $pr = PullRequest::factory()->for($this->repo)->create();

    $this->postJson('/api/v1/pull-requests/ignore', ['ids' => [$pr->id]])->assertUnprocessable();
});

it('attiva l\'auto-merge tramite GraphQL', function () {
    $pr = PullRequest::factory()->for($this->repo)->dependabot()->create(['node_id' => 'PR_kw1']);

    $this->postJson("/api/v1/pull-requests/{$pr->id}/auto-merge", ['enabled' => true])
        ->assertOk()->assertJsonPath('data.auto_merge_enabled', true);

    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/graphql') && $r['variables']['method'] === 'SQUASH');
});

it('chiude una PR e pubblica un commento', function () {
    $pr = PullRequest::factory()->for($this->repo)->create();

    $this->postJson("/api/v1/pull-requests/{$pr->id}/comments", ['body' => 'Ci penso io'])->assertCreated();
    $this->postJson("/api/v1/pull-requests/{$pr->id}/close")->assertOk()->assertJsonPath('data.state', 'closed');
});

it('valida le azioni in blocco', function () {
    $this->postJson('/api/v1/pull-requests/merge', ['ids' => []])->assertUnprocessable();
    $this->postJson('/api/v1/pull-requests/1/comments', ['body' => ''])->assertUnprocessable();
});
