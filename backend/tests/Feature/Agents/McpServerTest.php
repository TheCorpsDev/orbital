<?php

use App\Models\Task;
use App\Models\User;
use App\Models\AgentToken;
use App\Models\Repository;
use App\Support\Agents\AgentTokens;
use Illuminate\Testing\TestResponse;

/**
 * Chiamata JSON-RPC al server MCP con la chiave indicata.
 *
 * @param string|null $token Chiave dell'agente.
 * @param string $method Metodo MCP.
 * @param array<string, mixed> $params Parametri.
 *
 * @return TestResponse
 */
function mcp(?string $token, string $method, array $params = []): TestResponse
{
    $test = test();
    if ($token !== null) {
        $test->withToken($token);
    }

    return $test->postJson('/api/mcp', ['jsonrpc' => '2.0', 'id' => 1, 'method' => $method, 'params' => $params], ['Accept' => 'application/json, text/event-stream']);
}

/**
 * Esegue uno strumento e restituisce il JSON della risposta.
 *
 * @param string $token Chiave.
 * @param string $tool Nome dello strumento.
 * @param array<string, mixed> $arguments Argomenti.
 *
 * @return array<string, mixed>
 */
function callTool(string $token, string $tool, array $arguments = []): array
{
    $result = mcp($token, 'tools/call', ['name' => $tool, 'arguments' => $arguments])->assertOk()->json('result');
    expect($result['isError'] ?? false)->toBeFalse(json_encode($result));

    return (array) json_decode((string) $result['content'][0]['text'], true);
}

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->repo = Repository::factory()->followed()->create(['name' => 'orbital']);
    $this->reader = AgentTokens::create($this->user, 'Lettore', false)['plain'];
    $this->writer = AgentTokens::create($this->user, 'Claude Code', true)['plain'];
});

it('rifiuta le richieste senza chiave o con una chiave sconosciuta', function () {
    mcp(null, 'tools/list')->assertUnauthorized()->assertHeader('WWW-Authenticate');
    mcp('orb_inesistente', 'tools/list')->assertUnauthorized();
    mcp('token-sanctum-qualsiasi', 'tools/list')->assertUnauthorized();
});

it('mostra gli strumenti di scrittura solo alle chiavi con il permesso sui task', function () {
    $readerTools = collect(mcp($this->reader, 'tools/list')->assertOk()->json('result.tools'))->pluck('name');
    $writerTools = collect(mcp($this->writer, 'tools/list')->assertOk()->json('result.tools'))->pluck('name');

    expect($readerTools)->toContain('list_projects', 'list_tasks', 'get_task', 'list_pull_requests')
        ->not->toContain('create_task', 'update_task', 'delete_task')
        ->and($writerTools)->toContain('create_task', 'update_task', 'delete_task', 'add_checklist_item');
});

it('una chiave in sola lettura non può creare task', function () {
    mcp($this->reader, 'tools/call', ['name' => 'create_task', 'arguments' => ['project_id' => $this->repo->project_id, 'title' => 'No']]);

    expect(Task::count())->toBe(0);
});

it('legge progetti e task', function () {
    Task::factory()->for($this->repo->project)->create(['title' => 'Sistemare la CI']);

    $projects = callTool($this->reader, 'list_projects');
    expect(collect($projects['projects'])->pluck('name'))->toContain('orbital');

    $tasks = callTool($this->reader, 'list_tasks', ['project_id' => $this->repo->project_id]);
    expect(collect($tasks)->pluck('title'))->toContain('Sistemare la CI');

    $boards = callTool($this->reader, 'list_boards');
    expect($boards)->toHaveKeys(['general', 'projects', 'areas']);
});

it('crea, modifica, gestisce la checklist ed elimina un task', function () {
    $task = callTool($this->writer, 'create_task', [
        'project_id' => $this->repo->project_id,
        'title' => 'Aggiungere il server MCP',
        'priority' => 'high',
        'type' => 'feature',
        'checklist' => ['Definire gli strumenti'],
    ]);
    expect($task['title'])->toBe('Aggiungere il server MCP')->and($task['type'])->toBe('feature');

    $updated = callTool($this->writer, 'update_task', ['task_id' => $task['id'], 'status' => 'in_progress', 'priority' => 'low']);
    expect($updated['status'])->toBe('in_progress')->and($updated['priority'])->toBe('low');

    $withItem = callTool($this->writer, 'add_checklist_item', ['task_id' => $task['id'], 'text' => 'Scrivere i test']);
    $item = collect($withItem['checklist'])->firstWhere('text', 'Scrivere i test');
    $checked = callTool($this->writer, 'update_checklist_item', ['task_id' => $task['id'], 'item_id' => $item['id'], 'done' => true]);
    expect(collect($checked['checklist'])->firstWhere('id', $item['id'])['done'])->toBeTrue();

    mcp($this->writer, 'tools/call', ['name' => 'delete_task', 'arguments' => ['task_id' => $task['id']]])->assertOk();
    expect(Task::find($task['id']))->toBeNull();
});

it('segnala gli errori di validazione all\'agente', function () {
    $result = mcp($this->writer, 'tools/call', ['name' => 'create_task', 'arguments' => ['title' => '']])->assertOk()->json('result');

    expect($result['isError'])->toBeTrue();
});

it('registra l\'ultimo uso della chiave', function () {
    mcp($this->reader, 'tools/list')->assertOk();

    expect(AgentToken::where('name', 'Lettore')->value('last_used_at'))->not->toBeNull();
});
