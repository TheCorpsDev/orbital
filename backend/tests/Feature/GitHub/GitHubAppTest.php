<?php

use App\Models\User;
use App\Models\Repository;
use Laravel\Sanctum\Sanctum;
use App\Models\GitHubInstallation;
use Illuminate\Support\Facades\Http;

/**
 * Payload di un repository come lo restituisce GitHub.
 *
 * @param int $id Identificativo GitHub.
 * @param string $name Nome del repository.
 *
 * @return array<string, mixed>
 */
function githubRepoPayload(int $id, string $name): array
{
    return [
        'id' => $id,
        'owner' => ['login' => 'octocat'],
        'name' => $name,
        'full_name' => "octocat/{$name}",
        'description' => null,
        'private' => true,
        'archived' => false,
        'language' => 'PHP',
        'default_branch' => 'main',
        'html_url' => "https://github.com/octocat/{$name}",
        'pushed_at' => '2026-11-01T10:00:00Z',
    ];
}

beforeEach(function () {
    configureGitHubApp();
    Sanctum::actingAs(User::factory()->create());
});

it('mostra lo stato della GitHub App con il link di installazione', function () {
    GitHubInstallation::factory()->create();

    $this->getJson('/api/v1/github/app')
        ->assertOk()
        ->assertJsonPath('data.configured', true)
        ->assertJsonPath('data.install_url', 'https://github.com/apps/orbital-test/installations/new')
        ->assertJsonCount(1, 'data.installations');
});

it('collega un\'installazione e sincronizza i repository', function () {
    Http::fake([
        'api.github.com/app/installations/99/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/app/installations/99' => Http::response([
            'id' => 99,
            'account' => ['login' => 'octocat', 'type' => 'User', 'avatar_url' => null],
            'repository_selection' => 'all',
        ]),
        'api.github.com/installation/repositories*' => Http::response([
            'total_count' => 2,
            'repositories' => [githubRepoPayload(1, 'orbital'), githubRepoPayload(2, 'hubshop')],
        ]),
    ]);

    $this->postJson('/api/v1/github/installations', ['installation_id' => 99])
        ->assertCreated()
        ->assertJsonPath('data.account_login', 'octocat');

    expect(Repository::pluck('name')->sort()->values()->all())->toBe(['hubshop', 'orbital']);
});

it('rifiuta un\'installazione di un account non autorizzato', function () {
    Http::fake([
        'api.github.com/app/installations/99' => Http::response([
            'id' => 99,
            'account' => ['login' => 'altro', 'type' => 'Organization'],
            'repository_selection' => 'selected',
        ]),
    ]);

    $this->postJson('/api/v1/github/installations', ['installation_id' => 99])->assertForbidden();

    expect(GitHubInstallation::count())->toBe(0);
});

it('restituisce 502 se GitHub risponde con errore', function () {
    Http::fake(['api.github.com/*' => Http::response([], 500)]);

    $this->postJson('/api/v1/github/installations', ['installation_id' => 99])->assertStatus(502);
});

it('restituisce 503 se la GitHub App non è configurata', function () {
    config(['github.app.id' => null]);

    $this->postJson('/api/v1/github/installations', ['installation_id' => 99])->assertStatus(503);
});

it('valida l\'identificativo dell\'installazione', function () {
    $this->postJson('/api/v1/github/installations', ['installation_id' => 'abc'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('installation_id');
});

it('risincronizza rimuovendo i repository non più accessibili', function () {
    $installation = GitHubInstallation::factory()->create(['github_id' => 77]);
    Repository::factory()->for($installation, 'installation')->create(['github_id' => 500, 'name' => 'vecchio']);

    Http::fake([
        'api.github.com/app/installations/77/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/installation/repositories*' => Http::response([
            'total_count' => 1,
            'repositories' => [githubRepoPayload(1, 'orbital')],
        ]),
    ]);

    $this->postJson("/api/v1/github/installations/{$installation->id}/sync")->assertOk();

    expect(Repository::pluck('name')->all())->toBe(['orbital']);
});
