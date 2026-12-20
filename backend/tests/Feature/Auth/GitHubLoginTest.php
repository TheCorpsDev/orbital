<?php

use App\Models\User;
use App\Models\Group;
use Illuminate\Support\Facades\Cache;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\GithubProvider;
use Laravel\Socialite\Two\User as SocialiteUser;

/**
 * Prepara Socialite finto che restituisce l'utente GitHub indicato.
 *
 * @param string $login Login GitHub restituito.
 *
 * @return void
 */
function fakeGitHubUser(string $login): void
{
    $githubUser = (new SocialiteUser)->map([
        'id' => 4242,
        'nickname' => $login,
        'name' => 'Octo Cat',
        'email' => 'octocat@example.com',
        'avatar' => 'https://avatars.example.com/u/4242',
    ]);

    $provider = Mockery::mock(GithubProvider::class);
    $provider->shouldReceive('stateless')->andReturnSelf();
    $provider->shouldReceive('getAccessTokenResponse')->andReturn(['access_token' => 'gho_test']);
    $provider->shouldReceive('userFromToken')->with('gho_test')->andReturn($githubUser);

    Socialite::shouldReceive('driver')->with('github')->andReturn($provider);
}

beforeEach(function () {
    config(['github.allowed_logins' => ['octocat'], 'app.frontend_url' => 'http://front.test']);
});

it('restituisce l\'URL di autorizzazione GitHub e salva lo state', function () {
    $response = $this->getJson('/api/v1/auth/github/redirect')->assertOk();

    $url = $response->json('data.url');
    expect($url)->toStartWith('https://github.com/login/oauth/authorize');

    parse_str((string) parse_url($url, PHP_URL_QUERY), $query);
    expect(Cache::get('auth:github-state:' . $query['state']))->toBeTrue();
});

it('completa il login, crea utente e insiemi predefiniti e rimanda al frontend con un codice monouso', function () {
    fakeGitHubUser('octocat');
    Cache::put('auth:github-state:abc', true, 600);

    $response = $this->get('/api/v1/auth/github/callback?code=xyz&state=abc');

    $response->assertRedirect();
    expect($response->headers->get('Location'))->toStartWith('http://front.test/accesso/github?codice=');
    expect(User::where('github_login', 'octocat')->exists())->toBeTrue();
    expect(Group::count())->toBe(4);
});

it('rifiuta un account fuori dall\'allowlist', function () {
    fakeGitHubUser('intruso');
    Cache::put('auth:github-state:abc', true, 600);

    $this->get('/api/v1/auth/github/callback?code=xyz&state=abc')
        ->assertRedirect('http://front.test/accesso/github?errore=non_autorizzato');

    expect(User::count())->toBe(0);
});

it('rifiuta uno state sconosciuto o già usato', function () {
    fakeGitHubUser('octocat');

    $this->get('/api/v1/auth/github/callback?code=xyz&state=sconosciuto')
        ->assertRedirect('http://front.test/accesso/github?errore=fallito');
});

it('tratta come annullato un callback senza codice', function () {
    $this->get('/api/v1/auth/github/callback?error=access_denied')
        ->assertRedirect('http://front.test/accesso/github?errore=annullato');
});

it('scambia il codice monouso con un token una sola volta', function () {
    $user = User::factory()->create();
    $code = str_repeat('a', 64);
    Cache::put("auth:login-code:{$code}", $user->id, 60);

    $this->postJson('/api/v1/auth/github/exchange', ['code' => $code])
        ->assertOk()
        ->assertJsonPath('data.user.id', $user->id)
        ->assertJsonStructure(['data' => ['token']]);

    $this->postJson('/api/v1/auth/github/exchange', ['code' => $code])->assertUnprocessable();
});

it('valida il formato del codice monouso', function () {
    $this->postJson('/api/v1/auth/github/exchange', ['code' => 'corto'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('code');
});

it('rifiuta chi si presenta con un login GitHub già legato a un altro account', function () {
    // Il proprietario aveva questo login con id 1; ora lo stesso nome arriva con l'id 4242.
    User::factory()->create(['github_id' => 1, 'github_login' => 'octocat']);
    fakeGitHubUser('octocat');
    Cache::put('auth:github-state:abc', true, 600);

    $response = $this->get('/api/v1/auth/github/callback?code=xyz&state=abc');

    expect($response->headers->get('Location'))->toContain('errore=non_autorizzato');
    expect(User::where('github_id', 4242)->exists())->toBeFalse();
});
