<?php

use App\Models\Task;
use App\Models\User;
use App\Models\AiSetting;
use App\Models\TaskDraft;
use App\Models\Repository;
use Laravel\Sanctum\Sanctum;
use App\Enums\TaskDraftSource;
use App\Enums\TaskDraftStatus;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;
use Illuminate\Support\Facades\Queue;
use App\Jobs\ProcessTelegramUpdateJob;
use App\Support\Notifications\NotificationSettings;

const BOT = 'api.telegram.org/botT0KEN';
const CHAT = '555';

/**
 * Invia un aggiornamento al webhook con il segreto giusto.
 *
 * @param array<string, mixed> $update Aggiornamento della Bot API.
 */
function telegramUpdate(array $update): TestResponse
{
    return test()->postJson('/api/v1/telegram/webhook', $update, ['X-Telegram-Bot-Api-Secret-Token' => 'segreto-bot']);
}

/**
 * Messaggio di testo dalla chat indicata.
 */
function textMessage(string $text, string $chat = CHAT): array
{
    return ['update_id' => 1, 'message' => ['message_id' => 9, 'chat' => ['id' => (int) $chat], 'text' => $text]];
}

beforeEach(function () {
    config(['orbital.telegram.bot_token' => 'T0KEN', 'orbital.telegram.webhook_secret' => 'segreto-bot', 'app.frontend_url' => 'https://orbital.test']);
    $this->user = User::factory()->create();
    $this->repo = Repository::factory()->followed()->create(['name' => 'hubshop']);
    NotificationSettings::update(['telegram_chat_id' => CHAT, 'telegram_user_id' => $this->user->id]);
    AiSetting::forUser($this->user->id)->update(['groq_api_key' => 'gsk_utente', 'groq_key_last4' => 'ente']);

    Http::fake([
        BOT . '/sendMessage' => Http::response(['ok' => true, 'result' => ['message_id' => 77]]),
        BOT . '/getFile' => Http::response(['ok' => true, 'result' => ['file_path' => 'voice/file_1.oga']]),
        'api.telegram.org/file/botT0KEN/voice/file_1.oga' => Http::response('audio-ogg'),
        BOT . '/*' => Http::response(['ok' => true, 'result' => true]),
        'api.groq.com/openai/v1/audio/transcriptions' => Http::response(['text' => 'su hubshop sistemare il login']),
        'api.groq.com/openai/v1/chat/completions' => Http::response(['choices' => [['message' => ['content' => json_encode([
            'project_id' => $this->repo->id, 'column_id' => null, 'priority' => 'high',
            'title' => 'Correggere il login con Google', 'description' => 'Va in errore dopo l\'aggiornamento.',
            'checklist' => ['Riprodurre l\'errore', 'Correggere il callback'],
        ])]]]]),
    ]);
});

it('rifiuta il webhook senza il segreto', function () {
    $this->postJson('/api/v1/telegram/webhook', textMessage('ciao'))->assertUnauthorized();
    $this->postJson('/api/v1/telegram/webhook', textMessage('ciao'), ['X-Telegram-Bot-Api-Secret-Token' => 'sbagliato'])->assertUnauthorized();
});

it('mette in coda gli aggiornamenti', function () {
    Queue::fake();

    telegramUpdate(textMessage('ciao'))->assertOk();

    Queue::assertPushed(ProcessTelegramUpdateJob::class);
});

it('da un messaggio crea una bozza e risponde con riepilogo e bottoni', function () {
    telegramUpdate(textMessage('su hubshop priorità alta sistemare il login con google'))->assertOk();

    $draft = TaskDraft::firstOrFail();
    expect($draft->status)->toBe(TaskDraftStatus::Pending)
        ->and($draft->source)->toBe(TaskDraftSource::Telegram)
        ->and($draft->telegram_message_id)->toBe(77)
        ->and($draft->payload['project_id'])->toBe($this->repo->project_id);

    Http::assertSent(function (Request $r) use ($draft) {
        if (! str_ends_with($r->url(), '/sendMessage')) {
            return false;
        }
        $buttons = collect($r['reply_markup']['inline_keyboard'])->flatten(1);

        return str_contains($r['text'], 'Correggere il login con Google')
            && str_contains($r['text'], '📁 <b>hubshop</b>')
            && str_contains($r['text'], '🔴')
            && $buttons->contains('callback_data', 'draft:' . $draft->id . ':create')
            && $buttons->contains('url', 'https://orbital.test/board?bozza=' . $draft->id);
    });
    expect(Task::count())->toBe(0);
});

it('trascrive un vocale', function () {
    telegramUpdate(['update_id' => 2, 'message' => ['message_id' => 10, 'chat' => ['id' => (int) CHAT], 'voice' => ['file_id' => 'abc', 'duration' => 12]]])->assertOk();

    expect(TaskDraft::firstOrFail()->transcript)->toBe('su hubshop sistemare il login');
    Http::assertSent(fn (Request $r) => str_contains($r->url(), 'audio/transcriptions') && $r->hasHeader('Authorization', 'Bearer gsk_utente'));
    // Whisper rifiuta l'estensione «.oga» dei vocali di Telegram: il file parte come «.ogg».
    Http::assertSent(fn (Request $r) => str_contains($r->url(), 'audio/transcriptions') && str_contains($r->body(), 'filename="file_1.ogg"'));
});

it('senza chiave spiega come aggiungerla e non crea bozze', function () {
    AiSetting::forUser($this->user->id)->update(['groq_api_key' => null]);

    telegramUpdate(['update_id' => 3, 'message' => ['message_id' => 11, 'chat' => ['id' => (int) CHAT], 'voice' => ['file_id' => 'abc']]])->assertOk();

    expect(TaskDraft::count())->toBe(0);
    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/sendMessage') && str_contains($r['text'], 'Impostazioni › Intelligenza artificiale'));
});

it('ignora le chat non collegate', function () {
    telegramUpdate(textMessage('crea un task', '999'))->assertOk();

    expect(TaskDraft::count())->toBe(0);
    Http::assertNothingSent();
});

it('collega una nuova chat con il codice mostrato in Impostazioni', function () {
    NotificationSettings::update(['telegram_chat_id' => null, 'telegram_link_code' => 'orbital-abc12345']);

    telegramUpdate(textMessage('/start orbital-abc12345', '888'))->assertOk();

    expect(NotificationSettings::get()['telegram_chat_id'])->toBe('888')
        ->and(NotificationSettings::get()['telegram_link_code'])->toBeNull();
});

it('ignora un codice di collegamento scaduto', function () {
    NotificationSettings::update([
        'telegram_chat_id' => null,
        'telegram_link_code' => 'orbital-abc12345',
        'telegram_link_expires_at' => now()->subMinute()->toIso8601String(),
    ]);

    telegramUpdate(textMessage('/start orbital-abc12345', '888'))->assertOk();

    expect(NotificationSettings::get()['telegram_chat_id'])->toBeNull();
});

it('con ✅ crea il task e aggiorna il messaggio', function () {
    telegramUpdate(textMessage('su hubshop sistemare il login'));
    $draft = TaskDraft::firstOrFail();

    telegramUpdate(['update_id' => 4, 'callback_query' => ['id' => 'cb1', 'data' => 'draft:' . $draft->id . ':create', 'message' => ['message_id' => 77, 'chat' => ['id' => (int) CHAT]]]])->assertOk();

    $task = Task::with('checklist')->firstOrFail();
    expect($task->title)->toBe('Correggere il login con Google')
        ->and($task->priority->value)->toBe('high')
        ->and($task->checklist)->toHaveCount(2)
        ->and($draft->fresh()->status)->toBe(TaskDraftStatus::Created)
        ->and($draft->fresh()->task_id)->toBe($task->id);
    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/editMessageText') && str_contains($r['text'], 'Task creato'));

    // Un secondo tocco non crea doppioni.
    telegramUpdate(['update_id' => 5, 'callback_query' => ['id' => 'cb2', 'data' => 'draft:' . $draft->id . ':create', 'message' => ['message_id' => 77, 'chat' => ['id' => (int) CHAT]]]]);
    expect(Task::count())->toBe(1);
});

it('con ❌ annulla la bozza', function () {
    telegramUpdate(textMessage('su hubshop sistemare il login'));
    $draft = TaskDraft::firstOrFail();

    telegramUpdate(['update_id' => 6, 'callback_query' => ['id' => 'cb3', 'data' => 'draft:' . $draft->id . ':cancel', 'message' => ['message_id' => 77, 'chat' => ['id' => (int) CHAT]]]]);

    expect($draft->fresh()->status)->toBe(TaskDraftStatus::Cancelled)->and(Task::count())->toBe(0);
});

it('apre la bozza nell\'app solo al suo utente e la chiude quando il task è creato', function () {
    telegramUpdate(textMessage('su hubshop sistemare il login'));
    $draft = TaskDraft::firstOrFail();

    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/v1/ai/task-drafts/' . $draft->id)->assertNotFound();

    Sanctum::actingAs($this->user);
    $this->getJson('/api/v1/ai/task-drafts/' . $draft->id)
        ->assertOk()
        ->assertJsonPath('data.draft.title', 'Correggere il login con Google');

    $task = Task::factory()->for($this->repo->project)->create();
    $this->postJson('/api/v1/ai/task-drafts/' . $draft->id . '/complete', ['task_id' => $task->id])->assertNoContent();

    expect($draft->fresh()->status)->toBe(TaskDraftStatus::Created);
    $this->getJson('/api/v1/ai/task-drafts/' . $draft->id)->assertNotFound();
});

it('non apre bozze scadute', function () {
    Sanctum::actingAs($this->user);
    $draft = TaskDraft::create(['user_id' => $this->user->id, 'source' => TaskDraftSource::Telegram, 'status' => TaskDraftStatus::Pending, 'transcript' => 'x', 'payload' => [], 'expires_at' => now()->subMinute()]);

    $this->getJson('/api/v1/ai/task-drafts/' . $draft->id)->assertNotFound();
});

it('da Telegram crea un task per più progetti', function () {
    $other = Repository::factory()->followed()->create(['name' => 'portfolio']);
    // Le risposte finte registrate prima hanno la precedenza: si ripartono da zero con quella multiprogetto.
    Http::swap(new Factory);
    Http::fake([
        BOT . '/sendMessage' => Http::response(['ok' => true, 'result' => ['message_id' => 77]]),
        BOT . '/*' => Http::response(['ok' => true, 'result' => true]),
        'api.groq.com/openai/v1/chat/completions' => Http::response(['choices' => [['message' => ['content' => json_encode([
            'project_ids' => [$this->repo->project_id, $other->project_id], 'title' => 'Skill Cloudflare', 'priority' => 'high', 'checklist' => [],
        ])]]]]),
    ]);

    telegramUpdate(textMessage('in tutti i progetti attivare la skill di cloudflare'));
    $draft = TaskDraft::firstOrFail();
    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/sendMessage') && str_contains($r['text'], '2 progetti'));

    telegramUpdate(['update_id' => 9, 'callback_query' => ['id' => 'cb9', 'data' => 'draft:' . $draft->id . ':create', 'message' => ['message_id' => 77, 'chat' => ['id' => (int) CHAT]]]]);

    expect(Task::count())->toBe(2)->and(Task::pluck('task_group_id')->unique())->toHaveCount(1);
    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/editMessageText') && str_contains($r['text'], '2 task creati'));
});
