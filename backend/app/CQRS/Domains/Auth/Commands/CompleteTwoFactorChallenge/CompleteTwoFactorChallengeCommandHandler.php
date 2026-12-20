<?php

namespace App\CQRS\Domains\Auth\Commands\CompleteTwoFactorChallenge;

use App\Models\User;
use App\Data\Auth\AuthTokenData;
use Illuminate\Support\Facades\Cache;
use App\CQRS\Domains\Auth\Support\AccessTokens;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Consuma la sfida ed emette il token.
 */
class CompleteTwoFactorChallengeCommandHandler implements CommandHandlerInterface
{
    /**
     * Completa l'accesso.
     *
     * @param CompleteTwoFactorChallengeCommand $command Sfida e codice.
     *
     * @return AuthTokenData
     */
    public function handle(CompleteTwoFactorChallengeCommand $command): AuthTokenData
    {
        $pending = (array) Cache::pull(AccessTokens::challengeKey($command->challenge));

        return AccessTokens::issue(User::findOrFail($pending['user_id']), $pending['device'] ?? null, twoFactorPassed: true);
    }
}
