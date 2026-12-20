<?php

use App\Models\User;
use App\Models\Repository;
use Illuminate\Http\Request;
use Laravel\Sanctum\Sanctum;
use App\Models\GitHubInstallation;
use Illuminate\Support\Facades\Route;
use Illuminate\Http\Middleware\TrustProxies;

it('accede con email e password e restituisce un token', function () {
    $user = User::factory()->create(['email' => 'g@example.com', 'password' => 'segreta-123']);

    $this->postJson('/api/v1/auth/login', ['email' => 'g@example.com', 'password' => 'segreta-123'])
        ->assertOk()
        ->assertJsonPath('data.user.id', $user->id)
        ->assertJsonStructure(['data' => ['token']]);
});

it('rifiuta credenziali errate', function () {
    User::factory()->create(['email' => 'g@example.com', 'password' => 'segreta-123']);

    $this->postJson('/api/v1/auth/login', ['email' => 'g@example.com', 'password' => 'sbagliata'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');
});

it('limita i tentativi di login', function () {
    for ($i = 0; $i < 5; $i++) {
        $this->postJson('/api/v1/auth/login', ['email' => 'g@example.com', 'password' => 'x']);
    }

    $this->postJson('/api/v1/auth/login', ['email' => 'g@example.com', 'password' => 'x'])->assertTooManyRequests();
});

it('richiede autenticazione per le rotte protette', function (string $method, string $uri) {
    $this->json($method, $uri)->assertUnauthorized();
})->with([
    ['GET', '/api/v1/me'],
    ['POST', '/api/v1/auth/logout'],
    ['POST', '/api/v1/onboarding/complete'],
    ['GET', '/api/v1/github/app'],
    ['GET', '/api/v1/repositories'],
    ['GET', '/api/v1/groups'],
]);

it('restituisce l\'utente corrente con lo stato del primo avvio', function () {
    Sanctum::actingAs(User::factory()->notOnboarded()->create());

    $this->getJson('/api/v1/me')
        ->assertOk()
        ->assertJsonPath('data.user.onboarded', false)
        ->assertJsonPath('data.setup.has_installation', false)
        ->assertJsonPath('data.setup.followed_repositories_count', 0);
});

it('esce revocando il token corrente', function () {
    $user = User::factory()->create();
    $token = $user->createToken('test')->plainTextToken;

    $this->withToken($token)->postJson('/api/v1/auth/logout')->assertOk();

    expect($user->tokens()->count())->toBe(0);
});

it('esce da tutti i dispositivi revocando ogni token', function () {
    $user = User::factory()->create();
    $token = $user->createToken('browser')->plainTextToken;
    $user->createToken('iphone');

    $this->withToken($token)->postJson('/api/v1/auth/logout-everywhere')->assertOk();

    expect($user->tokens()->count())->toBe(0);
});

it('non chiude il primo avvio senza installazione', function () {
    Sanctum::actingAs(User::factory()->notOnboarded()->create());

    $this->postJson('/api/v1/onboarding/complete')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('installation');
});

it('non chiude il primo avvio senza repository seguiti', function () {
    Sanctum::actingAs(User::factory()->notOnboarded()->create());
    Repository::factory()->create();

    $this->postJson('/api/v1/onboarding/complete')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('repositories');
});

it('chiude il primo avvio quando i prerequisiti ci sono', function () {
    $user = User::factory()->notOnboarded()->create();
    Sanctum::actingAs($user);
    Repository::factory()->followed()->for(GitHubInstallation::factory(), 'installation')->create();

    $this->postJson('/api/v1/onboarding/complete')->assertOk();

    expect($user->fresh()->isOnboarded())->toBeTrue();
});

it('con i proxy fidati il limite di accessi conta ogni client separatamente', function () {
    config(['trustedproxy.proxies' => null]);
    TrustProxies::at(['10.0.0.1'], Request::HEADER_X_FORWARDED_FOR);

    $attempt = fn (string $client) => $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.1'])
        ->withHeaders(['X-Forwarded-For' => $client])
        ->postJson('/api/v1/auth/login', ['email' => 'nessuno@example.com', 'password' => 'sbagliata']);

    for ($i = 0; $i < 5; $i++) {
        $attempt('203.0.113.1');
    }

    $attempt('203.0.113.1')->assertStatus(429);
    $attempt('203.0.113.2')->assertStatus(422);
});

it('legge i proxy fidati da config/trustedproxy.php e ne ignora gli altri', function () {
    TrustProxies::flushState();
    TrustProxies::withHeaders(Request::HEADER_X_FORWARDED_FOR | Request::HEADER_X_FORWARDED_PROTO);
    Route::get('/_test/ip', fn (Request $request) => response()->json(['ip' => $request->ip()]));
    config(['trustedproxy.proxies' => ['10.0.0.1']]);

    $from = fn (string $proxy) => $this->withServerVariables(['REMOTE_ADDR' => $proxy])
        ->withHeaders(['X-Forwarded-For' => '203.0.113.7'])
        ->getJson('/_test/ip');

    $from('10.0.0.1')->assertOk()->assertJsonPath('ip', '203.0.113.7');
    $from('10.0.0.2')->assertOk()->assertJsonPath('ip', '10.0.0.2');

    config(['trustedproxy.proxies' => null]);
    $from('10.0.0.1')->assertOk()->assertJsonPath('ip', '10.0.0.1');
});
