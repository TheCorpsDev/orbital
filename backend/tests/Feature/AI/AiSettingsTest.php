<?php

use App\Models\User;
use App\Models\AiSetting;
use Laravel\Sanctum\Sanctum;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

const GROQ_KEY = 'gsk_TestChiave1234567890abcd';

beforeEach(function () {
    $this->withHeader('Accept-Language', 'it');
});

it('richiede l\'accesso', function () {
    $this->getJson('/api/v1/ai/settings')->assertUnauthorized();
    $this->putJson('/api/v1/ai/groq-key', ['key' => GROQ_KEY])->assertUnauthorized();
});

describe('con accesso', function () {
    beforeEach(function () {
        $this->user = User::factory()->create();
        Sanctum::actingAs($this->user);
    });

    it('parte senza chiave e con l\'assistente acceso', function () {
        $this->getJson('/api/v1/ai/settings')
            ->assertOk()
            ->assertJsonPath('data.voice.enabled', true)
            ->assertJsonPath('data.voice.language', 'it')
            ->assertJsonPath('data.groq.configured', false);
    });

    it('verifica la chiave su Groq e la salva cifrata senza mai restituirla', function () {
        Http::fake(['api.groq.com/openai/v1/models' => Http::response(['data' => []])]);

        $this->putJson('/api/v1/ai/groq-key', ['key' => '  ' . GROQ_KEY . "\n"])
            ->assertOk()
            ->assertJsonPath('message', 'Chiave verificata e salvata.')
            ->assertJsonPath('data.groq.configured', true)
            ->assertJsonPath('data.groq.last4', 'abcd')
            ->assertJsonMissing(['key' => GROQ_KEY])
            ->assertDontSee(GROQ_KEY);

        Http::assertSent(fn (Request $r) => $r->hasHeader('Authorization', 'Bearer ' . GROQ_KEY));
        $raw = DB::table('ai_settings')->where('user_id', $this->user->id)->value('groq_api_key');
        expect($raw)->not->toContain('gsk_')
            ->and(AiSetting::forUser($this->user->id)->groq_api_key)->toBe(GROQ_KEY);

        $this->getJson('/api/v1/ai/settings')->assertDontSee(GROQ_KEY);
    });

    it('rifiuta chiavi nel formato sbagliato o rifiutate da Groq', function () {
        $this->putJson('/api/v1/ai/groq-key', ['key' => 'sk-altro'])->assertUnprocessable()->assertJsonPath('errors.key.0', 'La chiave di Groq inizia con gsk_.');

        Http::fake(['api.groq.com/*' => Http::response(['error' => 'invalid'], 401)]);
        $this->putJson('/api/v1/ai/groq-key', ['key' => GROQ_KEY])->assertUnprocessable()->assertJsonValidationErrors('key');

        expect(AiSetting::forUser($this->user->id)->hasKey())->toBeFalse();
    });

    it('accetta la chiave anche se Groq risponde con il limite raggiunto', function () {
        Http::fake(['api.groq.com/*' => Http::response([], 429)]);

        $this->putJson('/api/v1/ai/groq-key', ['key' => GROQ_KEY])->assertOk()->assertJsonPath('data.groq.configured', true);
    });

    it('avvisa se Groq non risponde', function () {
        Http::fake(['api.groq.com/*' => Http::response([], 500)]);

        $this->putJson('/api/v1/ai/groq-key', ['key' => GROQ_KEY])->assertUnprocessable()->assertJsonPath('errors.key.0', 'Groq non risponde in questo momento: riprova tra poco.');
    });

    it('toglie la chiave', function () {
        AiSetting::forUser($this->user->id)->update(['groq_api_key' => GROQ_KEY, 'groq_key_last4' => 'abcd']);

        $this->deleteJson('/api/v1/ai/groq-key')
            ->assertOk()
            ->assertJsonPath('data.groq.configured', false)
            ->assertJsonPath('data.groq.last4', null);
    });

    it('salva le preferenze e valida la lingua', function () {
        $this->patchJson('/api/v1/ai/settings', ['voice_in_telegram' => false, 'voice_language' => 'en'])
            ->assertOk()
            ->assertJsonPath('data.voice.in_telegram', false)
            ->assertJsonPath('data.voice.language', 'en');

        $this->patchJson('/api/v1/ai/settings', ['voice_language' => 'klingon'])->assertUnprocessable();
    });

    it('tiene separate le chiavi di utenti diversi', function () {
        $other = User::factory()->create();
        AiSetting::forUser($other->id)->update(['groq_api_key' => GROQ_KEY, 'groq_key_last4' => 'abcd']);

        $this->getJson('/api/v1/ai/settings')->assertJsonPath('data.groq.configured', false);
    });

    it('limita i tentativi di salvataggio della chiave', function () {
        Http::fake(['api.groq.com/*' => Http::response([], 401)]);

        for ($i = 0; $i < 5; $i++) {
            $this->putJson('/api/v1/ai/groq-key', ['key' => GROQ_KEY])->assertUnprocessable();
        }

        $this->putJson('/api/v1/ai/groq-key', ['key' => GROQ_KEY])->assertTooManyRequests();
    });
});
