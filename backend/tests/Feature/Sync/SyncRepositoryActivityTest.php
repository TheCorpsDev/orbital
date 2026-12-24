<?php

use App\Models\Issue;
use App\Enums\CiStatus;
use App\Enums\IssueState;
use App\Enums\UpdateType;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use App\Enums\PullRequestState;
use App\Models\GitHubInstallation;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Event;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Exceptions\GitHub\GitHubApiException;
use Illuminate\Http\Client\Events\RequestSending;
use Illuminate\Http\Client\Factory as HttpFactory;
use App\CQRS\Domains\Sync\Commands\HandleGitHubWebhook\HandleGitHubWebhookCommand;
use App\CQRS\Domains\Sync\Commands\SyncRepositoryActivity\SyncRepositoryActivityCommand;

/**
 * Payload minimo di una PR come lo restituisce GitHub.
 *
 * @param int $number Numero della PR.
 * @param string $title Titolo.
 * @param string $author Autore.
 * @param string $ref Branch.
 *
 * @return array<string, mixed>
 */
function prPayload(int $number, string $title, string $author = 'dependabot[bot]', string $ref = 'dependabot/npm_and_yarn/axios'): array
{
    return [
        'id' => 1000 + $number, 'number' => $number, 'title' => $title, 'body' => 'Changelog…', 'draft' => false,
        'state' => 'open', 'user' => ['login' => $author], 'head' => ['ref' => $ref, 'sha' => 'sha' . $number],
        'base' => ['ref' => 'main'], 'html_url' => "https://github.com/o/r/pull/{$number}", 'labels' => [['name' => 'dependencies']],
        'created_at' => '2026-11-03T10:00:00Z', 'updated_at' => '2026-11-03T11:00:00Z', 'merged_at' => null, 'closed_at' => null,
        'additions' => 4, 'deletions' => 4, 'changed_files' => 2, 'mergeable_state' => 'clean', 'comments' => 1, 'review_comments' => 0,
    ];
}

/**
 * Risposte finte di GitHub per la sincronizzazione; le sostituzioni passate vincono su quelle predefinite.
 *
 * @param array<string, mixed> $overrides Risposte da usare al posto di quelle predefinite (stesso pattern di URL).
 *
 * @return array<string, mixed>
 */
function syncGitHubFakes(array $overrides = []): array
{
    return $overrides + [
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/pulls?*' => Http::response([
            prPayload(141, 'Bump axios from 1.7.7 to 1.7.9'),
            prPayload(139, 'Bump tailwindcss from 3.4.14 to 4.0.0'),
        ]),
        'api.github.com/repos/o/r/pulls/141' => Http::response(prPayload(141, 'Bump axios from 1.7.7 to 1.7.9')),
        'api.github.com/repos/o/r/pulls/139' => Http::response(prPayload(139, 'Bump tailwindcss from 3.4.14 to 4.0.0')),
        'api.github.com/repos/o/r/commits/sha141/check-runs*' => Http::response(['check_runs' => [['status' => 'completed', 'conclusion' => 'success']]]),
        'api.github.com/repos/o/r/commits/sha139/check-runs*' => Http::response(['check_runs' => [['status' => 'completed', 'conclusion' => 'failure']]]),
        'api.github.com/repos/o/r/commits/*/status' => Http::response(['state' => 'pending', 'total_count' => 0]),
        'api.github.com/repos/o/r/actions/runs*' => Http::response(['workflow_runs' => [[
            'id' => 9, 'workflow_id' => 3, 'name' => 'Tests', 'path' => '.github/workflows/tests.yml', 'run_number' => 77,
            'event' => 'push', 'status' => 'completed', 'conclusion' => 'success', 'head_branch' => 'main', 'head_sha' => 'abc',
            'display_title' => 'Merge #138', 'actor' => ['login' => 'octocat'], 'html_url' => 'https://github.com/o/r/actions/runs/9',
            'run_started_at' => '2026-11-03T10:00:00Z', 'updated_at' => '2026-11-03T10:02:14Z', 'pull_requests' => [],
        ]]]),
        'api.github.com/repos/o/r/issues?*' => Http::response([
            ['id' => 58, 'number' => 58, 'title' => 'Orari sbagliati', 'state' => 'open', 'user' => ['login' => 'cliente'], 'labels' => [['name' => 'bug']],
                'comments' => 2, 'html_url' => 'https://github.com/o/r/issues/58', 'created_at' => '2026-11-02T10:00:00Z', 'updated_at' => '2026-11-02T10:00:00Z'],
            ['id' => 141, 'number' => 141, 'title' => 'PR', 'state' => 'open', 'pull_request' => [], 'html_url' => 'x'],
        ]),
        'api.github.com/repos/o/r/releases/latest' => Http::response(['tag_name' => 'v2.4.1']),
        'api.github.com/repos/o/r/dependabot/alerts*' => Http::response([], 403),
    ];
}

beforeEach(function () {
    configureGitHubApp();
    $installation = GitHubInstallation::factory()->create(['github_id' => 55]);
    $this->repository = Repository::factory()->followed()->for($installation, 'installation')->create(['full_name' => 'o/r', 'name' => 'r']);

    Http::fake(syncGitHubFakes());
});

it('sincronizza PR con CI e dati Dependabot, esecuzioni, issue e release', function () {
    CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $this->repository->id));

    $axios = PullRequest::where('number', 141)->first();
    $tailwind = PullRequest::where('number', 139)->first();

    expect($axios->ci_status)->toBe(CiStatus::Success)
        ->and($axios->update_type)->toBe(UpdateType::Patch)
        ->and($axios->isReadyToMerge())->toBeTrue()
        ->and($tailwind->ci_status)->toBe(CiStatus::Failure)
        ->and($tailwind->update_type)->toBe(UpdateType::Major)
        ->and(WorkflowRun::first()->duration_seconds)->toBe(134)
        ->and(Issue::count())->toBe(1)
        ->and($this->repository->fresh()->latest_release_tag)->toBe('v2.4.1')
        ->and($this->repository->fresh()->security_alerts_count)->toBeNull();
});

it('chiude PR e issue non più aperte su GitHub', function () {
    $stale = PullRequest::factory()->for($this->repository)->create(['number' => 120]);
    $oldIssue = Issue::factory()->for($this->repository)->create(['number' => 40]);

    CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $this->repository->id));

    expect($stale->fresh()->state)->toBe(PullRequestState::Closed)
        ->and($oldIssue->fresh()->state)->toBe(IssueState::Closed);
});

it('non tiene aperta una transazione del database mentre chiama GitHub', function () {
    $outside = DB::transactionLevel();
    $levels = [];
    Event::listen(RequestSending::class, function () use (&$levels): void {
        $levels[] = DB::transactionLevel();
    });

    CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $this->repository->id));

    expect($levels)->not->toBeEmpty()
        ->and(array_values(array_unique($levels)))->toBe([$outside]);
});

it('se GitHub fallisce sul dettaglio di una PR non salva nulla a metà e non chiude le PR esistenti', function () {
    $stale = PullRequest::factory()->for($this->repository)->create(['number' => 100]);
    Http::swap(new HttpFactory);
    Http::fake(syncGitHubFakes(['api.github.com/repos/o/r/pulls/139' => Http::response(['message' => 'Server Error'], 500)]));

    expect(fn () => CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $this->repository->id)))
        ->toThrow(GitHubApiException::class);

    expect(PullRequest::query()->where('number', 141)->exists())->toBeFalse()
        ->and($stale->fresh()->state)->toBe(PullRequestState::Open)
        ->and($this->repository->fresh()->activity_synced_at)->toBeNull();
});

it('se GitHub fallisce sulle issue tiene PR ed esecuzioni già salvate ma non segna il repository come sincronizzato', function () {
    Http::swap(new HttpFactory);
    Http::fake(syncGitHubFakes(['api.github.com/repos/o/r/issues?*' => Http::response(['message' => 'Server Error'], 500)]));

    expect(fn () => CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $this->repository->id)))
        ->toThrow(GitHubApiException::class);

    expect($this->repository->pullRequests()->count())->toBe(2)
        ->and($this->repository->workflowRuns()->count())->toBe(1)
        ->and($this->repository->issues()->count())->toBe(0)
        ->and($this->repository->fresh()->activity_synced_at)->toBeNull();
});

it('rilegge la CI di una PR ferma, ma non il dettaglio', function () {
    CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $this->repository->id));
    Http::swap(new HttpFactory);
    Http::fake(syncGitHubFakes([
        'api.github.com/repos/o/r/commits/sha141/check-runs*' => Http::response(['check_runs' => [['status' => 'completed', 'conclusion' => 'failure']]]),
    ]));

    // Un controllo rilanciato cambia la CI ma non la data della PR; in locale non arriva neanche il webhook.
    CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $this->repository->id));

    expect(PullRequest::where('number', 141)->first()->ci_status)->toBe(CiStatus::Failure);
    Http::assertNotSent(fn ($request) => str_ends_with($request->url(), '/pulls/141'));
});

it('non mergia da solo un commit nuovo con la CI ancora in corso', function () {
    $this->repository->update(['auto_merge' => true, 'github_id' => 777]);
    PullRequest::factory()->for($this->repository)->create([
        'github_id' => 1141, 'number' => 141, 'head_sha' => 'vecchio', 'ci_status' => CiStatus::Success,
        'update_type' => UpdateType::Patch, 'is_dependabot' => true, 'additions' => 4,
    ]);
    Http::swap(new HttpFactory);
    Http::fake(syncGitHubFakes([
        'api.github.com/repos/o/r/commits/sha141/check-runs*' => Http::response(['check_runs' => [['status' => 'in_progress', 'conclusion' => null]]]),
        'api.github.com/repos/o/r/pulls/*/merge' => Http::response(['merged' => true]),
    ]));

    // Prima arriva il webhook con il nuovo commit, poi parte la sincronizzazione.
    CommandBus::dispatch(new HandleGitHubWebhookCommand('pull_request', [
        'action' => 'synchronize', 'repository' => ['id' => 777], 'pull_request' => prPayload(141, 'Bump axios from 1.7.7 to 1.7.9'),
    ]));
    CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $this->repository->id));

    expect(PullRequest::where('number', 141)->first()->ci_status)->toBe(CiStatus::Pending);
    Http::assertNotSent(fn ($request) => str_ends_with($request->url(), '/merge'));
});

it('non mergia da solo finché un workflow del commit è ancora in corso', function (string $status, bool $merges) {
    // Tra un job e il successivo tutti i controlli creati finora sono verdi, ma il workflow non è finito.
    $this->repository->update(['auto_merge' => true]);
    $run = ['id' => 10, 'workflow_id' => 3, 'name' => 'Tests', 'path' => '.github/workflows/tests.yml', 'run_number' => 78, 'event' => 'pull_request',
        'status' => $status, 'conclusion' => $status === 'completed' ? 'success' : null, 'head_branch' => 'dependabot/npm_and_yarn/axios', 'head_sha' => 'sha141',
        'html_url' => 'https://github.com/o/r/actions/runs/10', 'run_started_at' => '2026-11-03T11:00:00Z', 'updated_at' => '2026-11-03T11:01:00Z'];
    Http::swap(new HttpFactory);
    Http::fake(syncGitHubFakes([
        'api.github.com/repos/o/r/actions/runs*' => Http::response(['workflow_runs' => [$run]]),
        'api.github.com/repos/o/r/pulls/*/merge' => Http::response(['merged' => true]),
        'api.github.com/repos/o/r/git/refs/*' => Http::response([], 204),
    ]));

    CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $this->repository->id));

    expect(Http::recorded(fn ($request) => str_ends_with($request->url(), '/pulls/141/merge')))->toHaveCount($merges ? 1 : 0);
})->with([
    'in corso' => ['in_progress', false],
    'in coda' => ['queued', false],
    'concluso' => ['completed', true],
]);

it('legge tutti i controlli di un commit, anche oltre la prima pagina', function (array $lastPage, int $total, CiStatus $expected) {
    $passed = ['status' => 'completed', 'conclusion' => 'success'];
    Http::swap(new HttpFactory);
    Http::fake(syncGitHubFakes([
        'api.github.com/repos/o/r/commits/sha141/check-runs*' => fn ($request) => Http::response([
            'total_count' => $total,
            'check_runs' => str_ends_with($request->url(), '&page=2') ? $lastPage : array_fill(0, 100, $passed),
        ]),
    ]));

    CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $this->repository->id));

    expect(PullRequest::where('number', 141)->first()->ci_status)->toBe($expected);
})->with([
    'fallito in seconda pagina' => [[['status' => 'completed', 'conclusion' => 'failure']], 101, CiStatus::Failure],
    'in corso in seconda pagina' => [[['status' => 'in_progress', 'conclusion' => null]], 101, CiStatus::Pending],
    'tutti riusciti' => [[['status' => 'completed', 'conclusion' => 'success']], 101, CiStatus::Success],
    'elenco incompleto' => [[], 101, CiStatus::Pending],
]);

it('non mergia da solo un aggiornamento di cui non conosce il tipo', function () {
    $this->repository->update(['auto_merge' => true]);
    $payload = prPayload(141, 'Update axios requirement from ^1.7 to ^2.0');
    Http::swap(new HttpFactory);
    Http::fake(syncGitHubFakes([
        'api.github.com/repos/o/r/pulls?*' => Http::response([$payload]),
        'api.github.com/repos/o/r/pulls/141' => Http::response($payload),
        'api.github.com/repos/o/r/pulls/*/merge' => Http::response(['merged' => true]),
    ]));

    CommandBus::dispatch(new SyncRepositoryActivityCommand(repositoryId: $this->repository->id));

    expect(PullRequest::where('number', 141)->first()->ci_status)->toBe(CiStatus::Success);
    Http::assertNotSent(fn ($request) => str_ends_with($request->url(), '/merge'));
});
