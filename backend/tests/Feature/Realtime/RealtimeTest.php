<?php

use App\Models\Task;
use App\Models\User;
use App\Enums\TaskStatus;
use App\Models\Repository;
use App\Models\BoardColumn;
use App\Models\PullRequest;
use App\Enums\RealtimeTopic;
use Laravel\Sanctum\Sanctum;
use App\Events\WorkspaceChanged;
use App\Support\Agents\AgentTokens;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Broadcasting\BroadcastException;
use Illuminate\Contracts\Broadcasting\Factory as BroadcastFactory;

/**
 * Configura Reverb con credenziali di prova e registra i canali sul nuovo broadcaster.
 *
 * @return void
 */
function configureReverb(): void
{
    config([
        'broadcasting.default' => 'reverb',
        'broadcasting.connections.reverb.key' => 'chiave-pubblica',
        'broadcasting.connections.reverb.secret' => 'segreto-reverb',
        'broadcasting.connections.reverb.app_id' => 'orbital',
        'reverb.servers.reverb.path' => '/ws',
    ]);

    Broadcast::forgetDrivers();
    require base_path('routes/channels.php');
}

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->repo = Repository::factory()->followed()->create(['name' => 'orbital']);
    $this->withHeader('Accept-Language', 'it');
});

describe('configurazione', function () {
    it('richiede l\'accesso', function () {
        $this->getJson('/api/v1/realtime')->assertUnauthorized();
    });

    it('restituisce chiave pubblica, percorso, canale ed evento senza il segreto', function () {
        configureReverb();
        Sanctum::actingAs($this->user);

        $response = $this->getJson('/api/v1/realtime')->assertOk()
            ->assertJsonPath('data.enabled', true)
            ->assertJsonPath('data.key', 'chiave-pubblica')
            ->assertJsonPath('data.path', '/ws')
            ->assertJsonPath('data.channel', 'private-orbital.workspace')
            ->assertJsonPath('data.event', 'workspace.changed');

        expect($response->getContent())->not->toContain('segreto-reverb');
    });

    it('risulta disattivato senza Reverb o senza chiave', function () {
        Sanctum::actingAs($this->user);

        $this->getJson('/api/v1/realtime')->assertOk()
            ->assertJsonPath('data.enabled', false)
            ->assertJsonPath('data.key', null);

        config(['broadcasting.default' => 'reverb', 'broadcasting.connections.reverb.key' => '']);
        $this->getJson('/api/v1/realtime')->assertOk()->assertJsonPath('data.enabled', false);
    });
});

describe('autorizzazione del canale', function () {
    it('rifiuta chi non ha fatto l\'accesso', function () {
        configureReverb();

        $this->postJson('/api/v1/broadcasting/auth', ['socket_id' => '1234.5678', 'channel_name' => 'private-orbital.workspace'])
            ->assertUnauthorized();
    });

    it('firma l\'iscrizione al canale dello spazio di lavoro', function () {
        configureReverb();
        Sanctum::actingAs($this->user);

        $auth = $this->postJson('/api/v1/broadcasting/auth', ['socket_id' => '1234.5678', 'channel_name' => 'private-orbital.workspace'])
            ->assertOk()
            ->json('auth');

        expect($auth)->toStartWith('chiave-pubblica:');
    });

    it('rifiuta un canale che non esiste', function () {
        configureReverb();
        Sanctum::actingAs($this->user);

        $this->postJson('/api/v1/broadcasting/auth', ['socket_id' => '1234.5678', 'channel_name' => 'private-altro'])
            ->assertForbidden();
    });
});

describe('avvisi dopo le modifiche', function () {
    it('avvisa gli altri dispositivi quando un task viene spostato, escludendo chi lo ha spostato', function () {
        Event::fake([WorkspaceChanged::class]);
        Sanctum::actingAs($this->user);
        $task = Task::factory()->for($this->repo->project)->create(['status' => TaskStatus::Todo]);
        $column = BoardColumn::whereNull('project_id')->where('category', 'in_progress')->value('id');

        $this->withHeader('X-Socket-ID', '1234.5678')
            ->postJson("/api/v1/tasks/{$task->id}/move", ['board_column_id' => $column, 'position' => 0])
            ->assertOk();

        Event::assertDispatchedTimes(WorkspaceChanged::class, 1);
        Event::assertDispatched(WorkspaceChanged::class, fn (WorkspaceChanged $event) => $event->topics === [RealtimeTopic::Tasks] && $event->socket === '1234.5678');
    });

    it('avvisa quando un agente MCP modifica un task', function () {
        Event::fake([WorkspaceChanged::class]);
        $token = AgentTokens::create($this->user, 'Claude Code', true)['plain'];
        $task = Task::factory()->for($this->repo->project)->create(['status' => TaskStatus::Todo]);

        $this->withToken($token)->postJson('/api/mcp', [
            'jsonrpc' => '2.0',
            'id' => 1,
            'method' => 'tools/call',
            'params' => ['name' => 'update_task', 'arguments' => ['task_id' => $task->id, 'status' => 'in_progress']],
        ], ['Accept' => 'application/json, text/event-stream'])->assertOk()->assertJsonPath('result.isError', false);

        expect($task->fresh()->status)->toBe(TaskStatus::InProgress);
        Event::assertDispatched(WorkspaceChanged::class, fn (WorkspaceChanged $event) => $event->topics === [RealtimeTopic::Tasks] && $event->socket === null);
    });

    it('avvisa per board e task quando cambia una colonna', function () {
        Event::fake([WorkspaceChanged::class]);
        Sanctum::actingAs($this->user);

        $this->postJson('/api/v1/boards/columns', ['name' => 'QA', 'category' => 'review'])->assertOk();

        Event::assertDispatched(WorkspaceChanged::class, fn (WorkspaceChanged $event) => $event->topics === [RealtimeTopic::Boards, RealtimeTopic::Tasks]);
    });

    it('non avvisa quando il comando viene rifiutato o per le sole letture', function () {
        Event::fake([WorkspaceChanged::class]);
        Sanctum::actingAs($this->user);
        $foreign = PullRequest::factory()->create();

        $this->postJson('/api/v1/tasks', ['project_id' => $this->repo->project_id, 'title' => 'X', 'pull_request_id' => $foreign->id])
            ->assertUnprocessable();
        $this->postJson('/api/v1/tasks', ['title' => ''])->assertUnprocessable();
        $this->getJson('/api/v1/tasks')->assertOk();
        $this->getJson('/api/v1/boards')->assertOk();

        Event::assertNotDispatched(WorkspaceChanged::class);
    });

    it('avvisa per progetti e board quando si crea un progetto', function () {
        Event::fake([WorkspaceChanged::class]);
        Sanctum::actingAs($this->user);

        $this->postJson('/api/v1/projects', ['name' => 'Nuovo'])->assertCreated();

        Event::assertDispatched(WorkspaceChanged::class, fn (WorkspaceChanged $event) => $event->topics === [RealtimeTopic::Projects, RealtimeTopic::Boards]);
    });

    it('avvisa anche board e task quando un progetto cambia nome', function () {
        Event::fake([WorkspaceChanged::class]);
        Sanctum::actingAs($this->user);

        $this->patchJson("/api/v1/projects/{$this->repo->project_id}", ['name' => 'Orbital 2'])->assertOk();

        Event::assertDispatched(WorkspaceChanged::class, fn (WorkspaceChanged $event) => $event->topics === [RealtimeTopic::Projects, RealtimeTopic::Boards, RealtimeTopic::Tasks]);
    });

    it('avvisa solo per i progetti quando cambia il loro ordine', function () {
        Event::fake([WorkspaceChanged::class]);
        Sanctum::actingAs($this->user);
        $other = Repository::factory()->followed()->create(['name' => 'hubshop']);

        $this->putJson('/api/v1/projects/order', ['project_ids' => [$other->project_id, $this->repo->project_id]])->assertOk();

        Event::assertDispatched(WorkspaceChanged::class, fn (WorkspaceChanged $event) => $event->topics === [RealtimeTopic::Projects]);
    });

    it('salva comunque la modifica se Reverb non risponde', function () {
        Exceptions::fake();
        Sanctum::actingAs($this->user);
        $this->mock(BroadcastFactory::class)->shouldReceive('queue')->andThrow(new BroadcastException('Reverb non raggiungibile'));
        $task = Task::factory()->for($this->repo->project)->create(['status' => TaskStatus::Todo]);
        $column = BoardColumn::whereNull('project_id')->where('category', 'in_progress')->value('id');

        $this->postJson("/api/v1/tasks/{$task->id}/move", ['board_column_id' => $column, 'position' => 0])->assertOk();

        expect($task->fresh()->status)->toBe(TaskStatus::InProgress);
        Exceptions::assertReported(BroadcastException::class);
    });
});

it('trasmette solo gli argomenti sul canale privato dello spazio di lavoro', function () {
    $event = new WorkspaceChanged([RealtimeTopic::Boards, RealtimeTopic::Tasks]);

    expect($event->broadcastOn()->name)->toBe('private-orbital.workspace')
        ->and($event->broadcastAs())->toBe('workspace.changed')
        ->and($event->broadcastWith())->toBe(['topics' => ['boards', 'tasks']]);
});
