<?php

use App\Models\User;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use Laravel\Sanctum\Sanctum;
use App\Models\GitHubInstallation;
use Illuminate\Support\Facades\Http;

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
