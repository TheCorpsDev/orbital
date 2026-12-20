<?php

use App\Models\User;
use App\Models\Repository;
use Laravel\Sanctum\Sanctum;
use App\Support\BusinessRules;
use App\Models\GitHubInstallation;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Client\Factory as HttpFactory;

beforeEach(function () {
    configureGitHubApp();
    $installation = GitHubInstallation::factory()->create(['github_id' => 55]);
    $this->repo = Repository::factory()->followed()->for($installation, 'installation')->create(['full_name' => 'o/r']);
    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/languages' => Http::response(['PHP' => 750, 'TypeScript' => 250]),
        'api.github.com/repos/o/r/contributors*' => Http::response([
            ['login' => 'thecorps', 'avatar_url' => 'https://a/1', 'html_url' => 'https://github.com/thecorps', 'contributions' => 120, 'type' => 'User'],
            ['login' => 'dependabot[bot]', 'contributions' => 40, 'type' => 'Bot'],
        ]),
        'api.github.com/repos/o/r/releases/latest' => Http::response(['tag_name' => 'v1.4.0', 'name' => 'Primavera', 'published_at' => '2026-10-01T10:00:00Z', 'html_url' => 'https://github.com/o/r/releases/v1.4.0']),
        'api.github.com/repos/o/r' => Http::response([
            'description' => 'Dashboard GitHub', 'homepage' => 'https://orbital.test', 'topics' => ['laravel', 'react'],
            'license' => ['spdx_id' => 'MIT', 'name' => 'MIT License'], 'stargazers_count' => 12, 'forks_count' => 3,
            'subscribers_count' => 2, 'open_issues_count' => 4, 'size' => 2048, 'default_branch' => 'main', 'visibility' => 'private',
            'created_at' => '2025-01-10T09:00:00Z', 'pushed_at' => '2026-11-04T18:00:00Z',
        ]),
    ]);
});

it('richiede l\'accesso', function () {
    $this->getJson("/api/v1/projects/{$this->repo->project_id}/info")->assertUnauthorized();
});

it('legge le informazioni del progetto da GitHub e le tiene in cache', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->getJson("/api/v1/projects/{$this->repo->project_id}/info")
        ->assertOk()
        ->assertJsonPath('data.available', true)
        ->assertJsonPath('data.homepage', 'https://orbital.test')
        ->assertJsonPath('data.topics', ['laravel', 'react'])
        ->assertJsonPath('data.license', 'MIT')
        ->assertJsonPath('data.stars', 12)
        ->assertJsonPath('data.languages.0.name', 'PHP')
        ->assertJsonPath('data.languages.0.percent', 75)
        ->assertJsonPath('data.contributors_count', 2)
        ->assertJsonCount(1, 'data.contributors')
        ->assertJsonPath('data.release.tag', 'v1.4.0');

    $calls = count(Http::recorded());
    $this->getJson("/api/v1/projects/{$this->repo->project_id}/info")->assertOk();
    expect(count(Http::recorded()))->toBe($calls);

    $this->getJson("/api/v1/projects/{$this->repo->project_id}/info?aggiorna=1")->assertOk();
    expect(count(Http::recorded()))->toBeGreaterThan($calls);
});

it('risponde subito con il dato scaduto e lo rilegge da GitHub in sottofondo', function () {
    Sanctum::actingAs(User::factory()->create());
    $this->getJson("/api/v1/projects/{$this->repo->project_id}/info")->assertJsonPath('data.stars', 12);

    // Su GitHub il dato cambia e la cache scade: la risposta arriva subito con il dato precedente.
    Http::swap(new HttpFactory);
    Http::fake([
        'api.github.com/app/installations/55/access_tokens' => Http::response(['token' => 'ghs_test'], 201),
        'api.github.com/repos/o/r/*' => Http::response([]),
        'api.github.com/repos/o/r' => Http::response(['stargazers_count' => 99]),
    ]);
    $this->travel(BusinessRules::PROJECT_INFO_CACHE_SECONDS + 60)->seconds();

    $this->getJson("/api/v1/projects/{$this->repo->project_id}/info")->assertJsonPath('data.stars', 12);
    $this->getJson("/api/v1/projects/{$this->repo->project_id}/info")->assertJsonPath('data.stars', 99);
});

it('restituisce i dati sincronizzati se GitHub non risponde', function () {
    Sanctum::actingAs(User::factory()->create());
    Http::fake(['api.github.com/repos/*' => Http::response([], 404), 'api.github.com/*' => Http::response(['token' => 'ghs_test'], 201)]);
    $other = Repository::factory()->followed()->for($this->repo->installation, 'installation')->create(['full_name' => 'o/assente', 'description' => 'Descrizione locale']);

    $this->getJson("/api/v1/projects/{$other->project_id}/info")
        ->assertOk()
        ->assertJsonPath('data.available', false)
        ->assertJsonPath('data.description', 'Descrizione locale')
        ->assertJsonPath('data.release', null);
});

it('mostra i dati sincronizzati se la GitHub App non è configurata', function () {
    Sanctum::actingAs(User::factory()->create());
    config(['github.app.id' => null]);

    $this->getJson("/api/v1/projects/{$this->repo->project_id}/info")
        ->assertOk()
        ->assertJsonPath('data.available', false);
});

it('restituisce 404 per un progetto inesistente', function () {
    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/v1/projects/999/info')->assertNotFound();
});
