<?php

namespace App\Http\Controllers\Api\V1\Agents;

use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Resources\Api\V1\Agents\AgentTokenResource;
use App\Http\Requests\Api\V1\Agents\StoreAgentTokenRequest;
use App\CQRS\Domains\Agents\Queries\ListAgentTokens\ListAgentTokensQuery;
use App\CQRS\Domains\Agents\Commands\CreateAgentToken\CreateAgentTokenCommand;
use App\CQRS\Domains\Agents\Commands\RevokeAgentToken\RevokeAgentTokenCommand;

/**
 * Chiavi con cui gli agenti (Claude Code, Codex…) si collegano al server MCP di Orbital.
 */
class AgentTokenController extends Controller
{
    use ApiResponse;

    /**
     * Indirizzo del server MCP e chiavi dell'utente.
     *
     * @param Request $request Richiesta.
     *
     * @return JsonResponse
     */
    public function index(Request $request): JsonResponse
    {
        return $this->success(data: [
            'mcp_url' => $this->mcpUrl(),
            'tokens' => AgentTokenResource::collection(QueryBus::dispatch(new ListAgentTokensQuery(userId: (int) $request->user()?->getAuthIdentifier()))),
        ]);
    }

    /**
     * Crea una chiave e la restituisce in chiaro, una sola volta.
     *
     * @param StoreAgentTokenRequest $request Nome e permessi.
     *
     * @return JsonResponse
     */
    public function store(StoreAgentTokenRequest $request): JsonResponse
    {
        $created = CommandBus::dispatch(new CreateAgentTokenCommand(
            userId: (int) $request->user()?->getAuthIdentifier(),
            name: (string) $request->validated('name'),
            canManageTasks: (bool) $request->validated('can_manage_tasks', false),
        ));

        return $this->created(data: [
            'token' => new AgentTokenResource($created['token']),
            'plain_token' => $created['plain'],
            'mcp_url' => $this->mcpUrl(),
        ], message: trans('agents.created'));
    }

    /**
     * Revoca una chiave.
     *
     * @param Request $request Richiesta.
     * @param int $token Identificativo della chiave.
     *
     * @return JsonResponse
     */
    public function destroy(Request $request, int $token): JsonResponse
    {
        CommandBus::dispatch(new RevokeAgentTokenCommand(userId: (int) $request->user()?->getAuthIdentifier(), tokenId: $token));

        return $this->success(message: trans('agents.revoked'));
    }

    /**
     * Indirizzo pubblico del server MCP.
     *
     * @return string
     */
    private function mcpUrl(): string
    {
        return rtrim((string) config('app.url'), '/') . '/api/mcp';
    }
}
