<?php

use App\Models\User;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use Laravel\Sanctum\Sanctum;
use App\Models\GitHubInstallation;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Symfony\Component\HttpFoundation\Response;

it('unisce controlli, file, commenti, note di rilascio e stesso aggiornamento altrove', function () {
    configureGitHubApp();
    Sanctum::actingAs(User::factory()->create());
    $installation = GitHubInstallation::factory()->create(['github_id' => 55]);
    $repo = Repository::factory()->followed()->for($installation, 'installation')->create(['full_name' => 'o/r']);
    $run = WorkflowRun::factory()->for($repo)->create(['github_id' => 4242]);
    $body = "<details>\n<summary>Release notes</summary>\n<blockquote>\n<h2>v1.7.9</h2>\n<ul>\n<li>Fix &amp; migliora i <code>timeout</code></li>\n</ul>\n<h2>v1.7.8</h2>\n<ul><li>Altro</li></ul>\n</blockquote>\n</details>\n![Dependabot compatibility score](https://dependabot-badges.githubapp.com/badges/compatibility_score?x=1)";
    $pr = PullRequest::factory()->for($repo)->dependabot()->create(['number' => 141, 'body' => $body, 'head_sha' => 'abc']);
    $other = Repository::factory()->followed()->create();
    PullRequest::factory()->for($other)->dependabot()->create();

    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/commits/abc/check-runs*' => Http::response(['check_runs' => [[
            'name' => 'tests', 'status' => 'completed', 'conclusion' => 'success', 'app' => ['name' => 'GitHub Actions'],
            'started_at' => '2026-11-03T10:00:00Z', 'completed_at' => '2026-11-03T10:01:30Z',
            'details_url' => 'https://github.com/o/r/actions/runs/4242/job/1', 'html_url' => 'https://github.com/o/r/runs/1',
        ]]]),
        'api.github.com/repos/o/r/pulls/141/files*' => Http::response([['filename' => 'package-lock.json', 'additions' => 12, 'deletions' => 12]]),
        'api.github.com/repos/o/r/issues/141/comments*' => Http::response([['id' => 3, 'user' => ['login' => 'octocat'], 'body' => 'ok', 'created_at' => '2026-11-03T11:00:00Z']]),
    ]);

    $this->getJson("/api/v1/pull-requests/{$pr->id}")
        ->assertOk()
        ->assertJsonPath('data.checks.0.duration_seconds', 90)
        ->assertJsonPath('data.checks.0.run_id', $run->id)
        ->assertJsonPath('data.files.0.filename', 'package-lock.json')
        ->assertJsonPath('data.comments.0.author', 'octocat')
        ->assertJsonPath('data.release_notes.0.version', 'v1.7.9')
        ->assertJsonPath('data.release_notes.0.items.0', 'Fix & migliora i timeout')
        ->assertJsonPath('data.compatibility_badge', 'https://dependabot-badges.githubapp.com/badges/compatibility_score?x=1')
        ->assertJsonCount(1, 'data.same_update');
});

it('legge anche le pagine successive quando i file modificati sono più di cento', function () {
    configureGitHubApp();
    Sanctum::actingAs(User::factory()->create());
    $installation = GitHubInstallation::factory()->create(['github_id' => 55]);
    $repo = Repository::factory()->followed()->for($installation, 'installation')->create(['full_name' => 'o/r']);
    $pr = PullRequest::factory()->for($repo)->create(['number' => 7, 'head_sha' => 'abc']);
    $files = fn (int $from, int $to): array => array_map(fn (int $i): array => ['filename' => "file-{$i}.php"], range($from, $to));

    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/commits/abc/check-runs*' => Http::response(['check_runs' => []]),
        'api.github.com/repos/o/r/pulls/7/files*page=2*' => Http::response($files(101, 130)),
        'api.github.com/repos/o/r/pulls/7/files*' => Http::response($files(1, 100)),
        'api.github.com/repos/o/r/issues/7/comments*' => Http::response([]),
    ]);

    $this->getJson("/api/v1/pull-requests/{$pr->id}")
        ->assertOk()
        ->assertJsonCount(130, 'data.files')
        ->assertJsonPath('data.files.129.filename', 'file-130.php');
});

it('mostra tutti i controlli anche quando sono più di cento, con una sola lettura delle esecuzioni', function () {
    configureGitHubApp();
    Sanctum::actingAs(User::factory()->create());
    $installation = GitHubInstallation::factory()->create(['github_id' => 55]);
    $repo = Repository::factory()->followed()->for($installation, 'installation')->create(['full_name' => 'o/r']);
    $first = WorkflowRun::factory()->for($repo)->create(['github_id' => 9001]);
    $last = WorkflowRun::factory()->for($repo)->create(['github_id' => 9150]);
    $pr = PullRequest::factory()->for($repo)->create(['number' => 7, 'head_sha' => 'abc']);
    $checks = fn (int $from, int $to): array => ['total_count' => 150, 'check_runs' => array_map(fn (int $i): array => [
        'name' => "test-{$i}", 'status' => 'completed', 'conclusion' => $i === 150 ? 'failure' : 'success',
        'details_url' => 'https://github.com/o/r/actions/runs/' . (9000 + $i) . '/job/1',
    ], range($from, $to))];

    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/commits/abc/check-runs*page=2*' => Http::response($checks(101, 150)),
        'api.github.com/repos/o/r/commits/abc/check-runs*' => Http::response($checks(1, 100)),
        'api.github.com/repos/o/r/*' => Http::response([]),
    ]);
    DB::enableQueryLog();

    $this->getJson("/api/v1/pull-requests/{$pr->id}")
        ->assertOk()
        ->assertJsonCount(150, 'data.checks')
        ->assertJsonPath('data.checks.0.run_id', $first->id)
        ->assertJsonPath('data.checks.1.run_id', null)
        ->assertJsonPath('data.checks.149.name', 'test-150')
        ->assertJsonPath('data.checks.149.conclusion', 'failure')
        ->assertJsonPath('data.checks.149.run_id', $last->id);

    expect(collect(DB::getQueryLog())->filter(fn (array $q): bool => str_contains($q['query'], 'from "workflow_runs"')))->toHaveCount(1);
});

it('fino a cento controlli non chiede altre pagine a GitHub', function () {
    configureGitHubApp();
    Sanctum::actingAs(User::factory()->create());
    $installation = GitHubInstallation::factory()->create(['github_id' => 55]);
    $repo = Repository::factory()->followed()->for($installation, 'installation')->create(['full_name' => 'o/r']);
    $pr = PullRequest::factory()->for($repo)->create(['number' => 7, 'head_sha' => 'abc']);
    $checks = array_map(fn (int $i): array => ['name' => "test-{$i}", 'status' => 'completed', 'conclusion' => 'success'], range(1, 100));

    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/commits/abc/check-runs*' => Http::response(['total_count' => 100, 'check_runs' => $checks]),
        'api.github.com/repos/o/r/*' => Http::response([]),
    ]);

    $this->getJson("/api/v1/pull-requests/{$pr->id}")->assertOk()->assertJsonCount(100, 'data.checks');

    expect(Http::recorded(fn (Request $request): bool => str_contains($request->url(), 'check-runs')))->toHaveCount(1);
});

it('segnala l\'errore se una delle letture da GitHub non riesce', function (int $status) {
    configureGitHubApp();
    Sanctum::actingAs(User::factory()->create());
    $installation = GitHubInstallation::factory()->create(['github_id' => 55]);
    $repo = Repository::factory()->followed()->for($installation, 'installation')->create(['full_name' => 'o/r']);
    $pr = PullRequest::factory()->for($repo)->create(['number' => 7, 'head_sha' => 'abc']);

    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/pulls/7/files*' => $status === 0 ? Http::failedConnection() : Http::response(['message' => 'x'], $status),
        'api.github.com/repos/o/r/*' => Http::response([]),
    ]);

    $this->getJson("/api/v1/pull-requests/{$pr->id}")->assertStatus(Response::HTTP_BAD_GATEWAY);
})->with(['errore del server' => 500, 'rete assente' => 0]);
