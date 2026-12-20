<?php

use App\Models\Area;
use App\Models\User;
use App\Models\Issue;
use App\Models\AiSetting;
use App\Models\Repository;
use App\Models\BoardColumn;
use App\Models\PullRequest;
use Laravel\Sanctum\Sanctum;
use Illuminate\Http\UploadedFile;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use GuzzleHttp\Promise\PromiseInterface;

/**
 * Risposta finta della chat di Groq con il JSON indicato.
 *
 * @param array<string, mixed> $answer Campi restituiti dal modello.
 */
function groqAnswer(array $answer): PromiseInterface
{
    return Http::response(['choices' => [['message' => ['content' => json_encode($answer)]]]]);
}

beforeEach(function () {
    $this->withHeader('Accept-Language', 'it');
    $this->user = User::factory()->create();
    Sanctum::actingAs($this->user);
    $this->hubshop = Repository::factory()->followed()->create(['name' => 'hubshop']);
    $this->other = Repository::factory()->followed()->create(['name' => 'portfolio']);
});

it('senza chiave mette il testo nella descrizione', function () {
    Http::fake();

    $this->postJson('/api/v1/ai/task-drafts', ['text' => 'sistemare il login con google. poi fare il deploy'])
        ->assertOk()
        ->assertJsonPath('data.ai', false)
        ->assertJsonPath('data.reason', 'no_key')
        ->assertJsonPath('data.draft.title', 'Sistemare il login con google.')
        ->assertJsonPath('data.draft.description', 'Sistemare il login con google. poi fare il deploy')
        ->assertJsonPath('data.draft.project_id', null);

    Http::assertNothingSent();
});

describe('con la chiave Groq', function () {
    beforeEach(function () {
        AiSetting::forUser($this->user->id)->update(['groq_api_key' => 'gsk_utente', 'groq_key_last4' => 'ente']);
    });

    it('compila i campi e scarta gli id che non tornano', function () {
        $column = BoardColumn::whereNull('project_id')->where('category', 'in_progress')->firstOrFail();
        PullRequest::factory()->for($this->hubshop)->create(['number' => 141, 'title' => 'Bump laravel/framework']);
        Issue::factory()->for($this->hubshop)->create(['title' => 'Login rotto']);

        Http::fake(['api.groq.com/openai/v1/chat/completions' => groqAnswer([
            'project_id' => $this->hubshop->project_id,
            'column_id' => $column->id,
            'priority' => 'urgentissima',
            'title' => 'Correggere il login con Google dopo l\'aggiornamento a Laravel 13',
            'description' => 'Dopo l\'aggiornamento l\'accesso con Google va in errore.',
            'checklist' => ['Riprodurre l\'errore', '', 42, 'Correggere il callback'],
            'pull_request_id' => 1,
        ])]);

        $this->postJson('/api/v1/ai/task-drafts', ['text' => 'su hubshop sistemare il login con google'])
            ->assertOk()
            ->assertJsonPath('data.ai', true)
            ->assertJsonPath('data.reason', null)
            ->assertJsonPath('data.draft.project_id', $this->hubshop->project_id)
            ->assertJsonPath('data.draft.board_column_id', $column->id)
            ->assertJsonPath('data.draft.priority', 'medium')
            ->assertJsonPath('data.draft.checklist', ['Riprodurre l\'errore', 'Correggere il callback'])
            ->assertJsonMissingPath('data.draft.pull_request_id')
            ->assertJsonMissingPath('data.draft.issue_id');

        // All'AI vanno solo progetti e colonne: niente PR né issue (si collegano a mano).
        Http::assertSent(fn (Request $r) => $r->hasHeader('Authorization', 'Bearer gsk_utente')
            && str_contains((string) $r['messages'][0]['content'], '"name":"hubshop"')
            && ! str_contains((string) $r['messages'][0]['content'], 'Bump laravel/framework')
            && ! str_contains((string) $r['messages'][0]['content'], 'Login rotto')
            && $r['response_format']['type'] === 'json_object');
    });

    it('ignora colonne di altri progetti', function () {
        Http::fake(['api.groq.com/*' => groqAnswer([
            'project_id' => $this->hubshop->project_id, 'column_id' => 99999, 'priority' => 'high', 'title' => 'Titolo', 'description' => null,
            'checklist' => [],
        ])]);

        $this->postJson('/api/v1/ai/task-drafts', ['text' => 'qualcosa'])
            ->assertJsonPath('data.draft.board_column_id', null)
            ->assertJsonPath('data.draft.priority', 'high');
    });

    it('oltre il limite gratuito ripiega sul testo', function () {
        Http::fake(['api.groq.com/*' => Http::response([], 429)]);

        $this->postJson('/api/v1/ai/task-drafts', ['text' => 'fare il deploy'])
            ->assertOk()
            ->assertJsonPath('data.ai', false)
            ->assertJsonPath('data.reason', 'rate_limited')
            ->assertJsonPath('data.draft.description', 'Fare il deploy');
    });

    it('con una risposta non valida ripiega sul testo', function () {
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => 'non è json']]]])]);

        $this->postJson('/api/v1/ai/task-drafts', ['text' => 'fare il deploy'])->assertJsonPath('data.reason', 'error');
    });

    it('trascrive una registrazione e la compila', function () {
        Http::fake([
            'api.groq.com/openai/v1/audio/transcriptions' => Http::response(['text' => 'su portfolio fare il deploy']),
            'api.groq.com/openai/v1/chat/completions' => groqAnswer(['project_id' => $this->other->project_id, 'title' => 'Fare il deploy', 'priority' => 'low', 'checklist' => []]),
        ]);

        $this->post('/api/v1/ai/task-drafts/audio', ['audio' => UploadedFile::fake()->create('dettato.webm', 40, 'audio/webm')], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.transcript', 'su portfolio fare il deploy')
            ->assertJsonPath('data.draft.project_id', $this->other->project_id);
    });

    it('passa a Whisper i nomi dei progetti perché non li traduca', function () {
        Repository::factory()->followed()->create(['name' => 'whoami-cms']);
        Http::fake([
            'api.groq.com/openai/v1/audio/transcriptions' => Http::response(['text' => 'su hubshop fare il deploy']),
            'api.groq.com/openai/v1/chat/completions' => groqAnswer(['project_id' => $this->hubshop->project_id, 'title' => 'Fare il deploy', 'priority' => 'low', 'checklist' => []]),
        ]);

        $this->post('/api/v1/ai/task-drafts/audio', ['audio' => UploadedFile::fake()->create('dettato.webm', 40, 'audio/webm')], ['Accept' => 'application/json'])->assertOk();

        Http::assertSent(function (Request $r) {
            if (! str_contains($r->url(), 'audio/transcriptions')) {
                return false;
            }
            $prompt = collect($r->data())->firstWhere('name', 'prompt')['contents'] ?? '';

            return str_contains($prompt, 'hubshop') && str_contains($prompt, 'whoami-cms') && str_contains($prompt, 'whoami cms');
        });
        Http::assertSent(fn (Request $r) => str_contains($r->url(), 'chat/completions') && str_contains((string) $r['messages'][0]['content'], 'vorrei split'));
    });

    it('se Groq non trascrive usa il testo dettato nel browser', function () {
        Http::fake(['api.groq.com/*' => Http::response([], 429)]);

        $this->post('/api/v1/ai/task-drafts/audio', ['audio' => UploadedFile::fake()->create('dettato.webm', 40, 'audio/webm'), 'hint' => 'su affitto fare il deploy'], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.transcript', 'su affitto fare il deploy')
            ->assertJsonPath('data.reason', 'rate_limited');
    });

    it('spenta, l\'assistente non chiama Groq', function () {
        Http::fake();
        AiSetting::forUser($this->user->id)->update(['voice_enabled' => false]);

        $this->postJson('/api/v1/ai/task-drafts', ['text' => 'fare il deploy'])->assertJsonPath('data.reason', 'disabled');
        Http::assertNothingSent();
    });
});

it('per l\'audio serve la chiave', function () {
    $this->post('/api/v1/ai/task-drafts/audio', ['audio' => UploadedFile::fake()->create('dettato.webm', 40, 'audio/webm')], ['Accept' => 'application/json'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('audio');
});

it('valida il testo e il formato audio', function () {
    $this->postJson('/api/v1/ai/task-drafts', ['text' => ''])->assertUnprocessable();
    $this->postJson('/api/v1/ai/task-drafts', ['text' => str_repeat('a', 4001)])->assertUnprocessable();
    $this->post('/api/v1/ai/task-drafts/audio', ['audio' => UploadedFile::fake()->create('virus.exe', 1)], ['Accept' => 'application/json'])->assertUnprocessable();
});

describe('aree e più progetti', function () {
    beforeEach(function () {
        AiSetting::forUser($this->user->id)->update(['groq_api_key' => 'gsk_utente', 'groq_key_last4' => 'ente']);
        $this->area = Area::create(['name' => 'VPS']);
    });

    it('riconosce un\'area e passa all\'AI le aree', function () {
        Http::fake(['api.groq.com/*' => groqAnswer(['area_id' => $this->area->id, 'project_id' => $this->hubshop->project_id, 'title' => 'Montare Uptime Kuma', 'priority' => 'medium', 'checklist' => []])]);

        $this->postJson('/api/v1/ai/task-drafts', ['text' => 'sulla vps montare uptime kuma'])
            ->assertJsonPath('data.draft.area_id', $this->area->id)
            ->assertJsonPath('data.draft.project_id', null)
            ->assertJsonPath('data.draft.project_ids', []);

        Http::assertSent(fn (Request $r) => str_contains((string) $r['messages'][0]['content'], '"name":"VPS"'));
    });

    it('riconosce più progetti e ignora quelli non seguiti', function () {
        $hidden = Repository::factory()->create(['is_followed' => false]);
        Http::fake(['api.groq.com/*' => groqAnswer(['project_ids' => [$this->hubshop->project_id, $this->other->project_id, $hidden->project_id], 'area_id' => $this->area->id, 'title' => 'Skill Cloudflare', 'priority' => 'high', 'checklist' => []])]);

        $this->postJson('/api/v1/ai/task-drafts', ['text' => 'in tutti i progetti attivare la skill di cloudflare'])
            ->assertJsonPath('data.draft.project_ids', [$this->hubshop->project_id, $this->other->project_id])
            ->assertJsonPath('data.draft.area_id', null)
            ->assertJsonPath('data.draft.project_id', null);
    });

    it('con un solo progetto valido nella lista non crea un gruppo', function () {
        Http::fake(['api.groq.com/*' => groqAnswer(['project_ids' => [$this->hubshop->project_id], 'project_id' => $this->hubshop->project_id, 'title' => 'Uno', 'priority' => 'low', 'checklist' => []])]);

        $this->postJson('/api/v1/ai/task-drafts', ['text' => 'uno'])
            ->assertJsonPath('data.draft.project_ids', [])
            ->assertJsonPath('data.draft.project_id', $this->hubshop->project_id);
    });
});
