<?php

namespace App\CQRS\Domains\Auth\Queries\ListSessions;

use App\Models\User;
use Laravel\Sanctum\PersonalAccessToken;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Elenca i token non scaduti, dal più usato di recente.
 */
class ListSessionsQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param ListSessionsQuery $query Utente e token corrente.
     *
     * @return list<array{id: int, device: string, last_used_at: string|null, current: bool}>
     */
    public function handle(ListSessionsQuery $query): array
    {
        return User::findOrFail($query->userId)->tokens()
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->orderByDesc('last_used_at')
            ->get()
            ->map(fn (PersonalAccessToken $token) => [
                'id' => (int) $token->id,
                'device' => (string) $token->name,
                'last_used_at' => $token->last_used_at?->toIso8601String(),
                'current' => (int) $token->id === $query->currentTokenId,
            ])
            ->values()
            ->all();
    }
}
