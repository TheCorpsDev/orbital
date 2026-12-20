<?php

use App\Models\User;
use App\Models\AgentToken;
use Laravel\Sanctum\Sanctum;
use App\Support\Agents\AgentTokens;

beforeEach(fn () => $this->withHeader('Accept-Language', 'it'));

it('richiede l\'accesso', function () {
    $this->getJson('/api/v1/agents/tokens')->assertUnauthorized();
    $this->postJson('/api/v1/agents/tokens', ['name' => 'Claude Code'])->assertUnauthorized();
});

describe('con accesso', function () {
    beforeEach(function () {
        $this->user = User::factory()->create();
        Sanctum::actingAs($this->user);
    });

    it('crea una chiave, la mostra in chiaro una sola volta e salva solo l\'impronta', function () {
        $response = $this->postJson('/api/v1/agents/tokens', ['name' => '  Claude Code  ', 'can_manage_tasks' => true])
            ->assertCreated()
            ->assertJsonPath('data.token.name', 'Claude Code')
            ->assertJsonPath('data.token.can_manage_tasks', true)
            ->assertJsonPath('data.mcp_url', rtrim((string) config('app.url'), '/') . '/api/mcp');

        $plain = $response->json('data.plain_token');
        $token = AgentToken::firstOrFail();

        expect($plain)->toStartWith(AgentTokens::PREFIX)
            ->and($token->token_hash)->toBe(hash('sha256', $plain))
            ->and($response->json('data.token.hint'))->toBe('orb_…' . substr($plain, -4));

        $this->getJson('/api/v1/agents/tokens')
            ->assertOk()
            ->assertJsonCount(1, 'data.tokens')
            ->assertJsonMissingPath('data.tokens.0.plain_token')
            ->assertJsonMissingPath('data.tokens.0.token_hash');
    });

    it('valida il nome', function () {
        $this->postJson('/api/v1/agents/tokens', ['name' => ''])->assertUnprocessable()->assertJsonValidationErrors('name');
    });

    it('revoca una propria chiave ma non quelle di altri', function () {
        $mine = AgentTokens::create($this->user, 'Codex', false)['token'];
        $other = AgentTokens::create(User::factory()->create(), 'Altro', false)['token'];

        $this->deleteJson("/api/v1/agents/tokens/{$other->id}")->assertNotFound();
        $this->deleteJson("/api/v1/agents/tokens/{$mine->id}")->assertOk();

        expect(AgentToken::find($mine->id))->toBeNull()->and(AgentToken::find($other->id))->not->toBeNull();
    });
});
