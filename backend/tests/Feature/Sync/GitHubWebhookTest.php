<?php

use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use App\Jobs\SyncRepositoryJob;
use Illuminate\Testing\TestResponse;
use Illuminate\Support\Facades\Queue;

/**
 * Invia un webhook firmato con il segreto di prova.
 *
 * @param string $event Evento GitHub.
 * @param array<string, mixed> $payload Corpo.
 * @param string|null $secret Segreto con cui firmare.
 *
 * @return TestResponse
 */
function sendWebhook(string $event, array $payload, ?string $secret = 'segreto-webhook')
{
    $body = json_encode($payload);
    $signature = 'sha256=' . hash_hmac('sha256', $body, (string) $secret);

    return test()->call('POST', '/api/v1/github/webhook', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_ACCEPT' => 'application/json',
        'HTTP_X_GITHUB_EVENT' => $event,
        'HTTP_X_HUB_SIGNATURE_256' => $signature,
    ], $body);
}

beforeEach(function () {
    configureGitHubApp();
    Queue::fake();
    $this->repository = Repository::factory()->followed()->create(['github_id' => 777]);
});

it('rifiuta un webhook con firma non valida', function () {
    sendWebhook('ping', ['zen' => 'x'], 'sbagliato')->assertUnauthorized();
});

it('salva la PR dal payload e accoda la sincronizzazione', function () {
    sendWebhook('pull_request', [
        'action' => 'opened',
        'repository' => ['id' => 777],
        'pull_request' => [
            'id' => 5, 'number' => 12, 'title' => 'Bump vite from 5.4.10 to 5.4.11', 'state' => 'open',
            'user' => ['login' => 'dependabot[bot]'], 'head' => ['ref' => 'dependabot/npm_and_yarn/vite', 'sha' => 'aaa'],
            'base' => ['ref' => 'main'], 'html_url' => 'https://github.com/o/r/pull/12', 'labels' => [],
            'created_at' => '2026-11-04T08:00:00Z', 'updated_at' => '2026-11-04T08:00:00Z',
        ],
    ])->assertOk()->assertJsonPath('data.result', 'processed');

    expect(PullRequest::where('number', 12)->first()->dependency_name)->toBe('vite');
    Queue::assertPushed(SyncRepositoryJob::class, fn ($job) => $job->repositoryId === $this->repository->id);
});

it('salva le esecuzioni concluse', function () {
    sendWebhook('workflow_run', [
        'action' => 'completed',
        'repository' => ['id' => 777],
        'workflow_run' => [
            'id' => 31, 'name' => 'Deploy', 'path' => '.github/workflows/deploy.yml', 'run_number' => 4, 'event' => 'push',
            'status' => 'completed', 'conclusion' => 'failure', 'head_branch' => 'main', 'head_sha' => 'bbb',
            'display_title' => 'Merge #140', 'html_url' => 'https://github.com/o/r/actions/runs/31',
            'run_started_at' => '2026-11-04T08:00:00Z', 'updated_at' => '2026-11-04T08:03:00Z',
        ],
    ])->assertOk();

    expect(WorkflowRun::first()->outcome())->toBe('fail');
});

it('ignora gli eventi di repository non seguiti', function () {
    sendWebhook('issues', ['repository' => ['id' => 1], 'issue' => []])->assertOk()->assertJsonPath('data.result', 'ignored');
    Queue::assertNothingPushed();
});
