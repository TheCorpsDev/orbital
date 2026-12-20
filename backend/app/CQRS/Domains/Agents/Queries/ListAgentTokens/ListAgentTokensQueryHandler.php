<?php

namespace App\CQRS\Domains\Agents\Queries\ListAgentTokens;

use App\Models\AgentToken;
use Illuminate\Database\Eloquent\Collection;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Restituisce le chiavi dell'utente.
 */
class ListAgentTokensQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param ListAgentTokensQuery $query Utente.
     *
     * @return Collection<int, AgentToken>
     */
    public function handle(ListAgentTokensQuery $query): Collection
    {
        return AgentToken::query()->where('user_id', $query->userId)->latest('id')->get();
    }
}
