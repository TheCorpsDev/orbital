<?php

use App\Models\User;
use Laravel\Sanctum\Sanctum;
use PragmaRX\Google2FA\Google2FA;
use Illuminate\Routing\Middleware\ThrottleRequests;

/**
 * Codice TOTP corrente per un segreto.
 *
 * @param string $secret Segreto.
 *
 * @return string
 */
function totp(string $secret): string
{
    return (new Google2FA)->getCurrentOtp($secret);
}

it('attiva la 2FA con il primo codice e poi la chiede all\'accesso', function () {
    $user = User::factory()->create(['email' => 'g@example.com', 'password' => 'segreta-123']);
    Sanctum::actingAs($user);

    $secret = $this->postJson('/api/v1/auth/two-factor/setup')->assertOk()->json('data.secret');
    $this->postJson('/api/v1/auth/two-factor/confirm', ['code' => '000000'])->assertUnprocessable();
    $this->postJson('/api/v1/auth/two-factor/confirm', ['code' => totp($secret)])->assertOk();
    expect($user->fresh()->hasTwoFactor())->toBeTrue();

    $this->app['auth']->forgetGuards();
    $challenge = $this->postJson('/api/v1/auth/login', ['email' => 'g@example.com', 'password' => 'segreta-123'])
        ->assertOk()
        ->assertJsonPath('data.token', null)
        ->json('data.two_factor_challenge');

    $this->postJson('/api/v1/auth/two-factor/challenge', ['challenge' => $challenge, 'code' => '123456'])->assertUnprocessable();
    $this->postJson('/api/v1/auth/two-factor/challenge', ['challenge' => $challenge, 'code' => totp($secret)])
        ->assertOk()
        ->assertJsonPath('data.user.two_factor_enabled', true)
        ->assertJsonStructure(['data' => ['token']]);
});

it('non riattiva la 2FA già attiva e la disattiva con un codice valido', function () {
    $secret = (new Google2FA)->generateSecretKey();
    $user = User::factory()->create(['two_factor_secret' => $secret, 'two_factor_confirmed_at' => now()]);
    Sanctum::actingAs($user);

    $this->postJson('/api/v1/auth/two-factor/setup')->assertUnprocessable();
    $this->postJson('/api/v1/auth/two-factor/disable', ['code' => totp($secret)])->assertOk();

    expect($user->fresh()->hasTwoFactor())->toBeFalse();
});

it('elenca le sessioni con il dispositivo e ne chiude una', function () {
    $user = User::factory()->create(['email' => 'g@example.com', 'password' => 'segreta-123']);
    $user->createToken('iPhone');
    $token = $this->withHeader('User-Agent', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit Chrome/130.0 Safari/537.36')
        ->postJson('/api/v1/auth/login', ['email' => 'g@example.com', 'password' => 'segreta-123'])->json('data.token');

    $sessions = $this->withToken($token)->getJson('/api/v1/auth/sessions')->assertOk()->json('data');
    $current = collect($sessions)->firstWhere('current', true);
    $other = collect($sessions)->firstWhere('current', false);

    expect($current['device'])->toBe('Chrome · Mac')->and($other['device'])->toBe('iPhone');
    $this->withToken($token)->deleteJson('/api/v1/auth/sessions/' . $other['id'])->assertOk();
    expect($user->tokens()->count())->toBe(1);
});

it('annulla la sfida 2FA dopo troppi codici errati, anche se poi il codice è giusto', function () {
    // Qui si prova il limite per sfida, non quello per indirizzo IP.
    $this->withoutMiddleware(ThrottleRequests::class);
    $user = User::factory()->create(['email' => 'g@example.com', 'password' => 'segreta-123']);
    Sanctum::actingAs($user);
    $secret = $this->postJson('/api/v1/auth/two-factor/setup')->assertOk()->json('data.secret');
    $this->postJson('/api/v1/auth/two-factor/confirm', ['code' => totp($secret)])->assertOk();

    $this->app['auth']->forgetGuards();
    $challenge = $this->postJson('/api/v1/auth/login', ['email' => 'g@example.com', 'password' => 'segreta-123'])->json('data.two_factor_challenge');

    for ($i = 0; $i < 5; $i++) {
        $this->postJson('/api/v1/auth/two-factor/challenge', ['challenge' => $challenge, 'code' => '123456'])->assertUnprocessable();
    }

    $this->postJson('/api/v1/auth/two-factor/challenge', ['challenge' => $challenge, 'code' => totp($secret)])->assertUnprocessable();
});

it('non accetta due volte lo stesso codice', function () {
    $secret = (new Google2FA)->generateSecretKey();
    User::factory()->create(['email' => 'g@example.com', 'password' => 'segreta-123', 'two_factor_secret' => $secret, 'two_factor_confirmed_at' => now()]);
    $code = totp($secret);
    $challenge = fn (): string => $this->postJson('/api/v1/auth/login', ['email' => 'g@example.com', 'password' => 'segreta-123'])->json('data.two_factor_challenge');

    $this->postJson('/api/v1/auth/two-factor/challenge', ['challenge' => $challenge(), 'code' => $code])->assertOk();

    // Chi ha visto il codice mentre veniva digitato non può riusarlo finché è ancora valido.
    $this->postJson('/api/v1/auth/two-factor/challenge', ['challenge' => $challenge(), 'code' => $code])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('code');
});
