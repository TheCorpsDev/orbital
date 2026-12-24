<?php

namespace App\CQRS\Domains\Auth\Commands\CompleteTwoFactorChallenge;

use App\Models\User;
use App\Support\BusinessRules;
use Illuminate\Support\Facades\Cache;
use App\CQRS\Domains\Auth\Support\TwoFactor;
use Illuminate\Validation\ValidationException;
use App\CQRS\Domains\Auth\Support\AccessTokens;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * La sfida deve esistere e il codice deve essere valido per quell'utente.
 */
class CompleteTwoFactorChallengeCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica sfida e codice.
     *
     * @param object $command Comando CompleteTwoFactorChallengeCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var CompleteTwoFactorChallengeCommand $command */
        $pending = Cache::get(AccessTokens::challengeKey($command->challenge));
        $user = is_array($pending) ? User::find($pending['user_id']) : null;

        if ($user === null || ! $user->hasTwoFactor()) {
            throw ValidationException::withMessages(['challenge' => trans('auth.two_factor_challenge_expired')]);
        }

        if (! TwoFactor::verifyOnce($user->id, (string) $user->two_factor_secret, $command->code)) {
            $attemptsKey = AccessTokens::challengeKey($command->challenge) . ':attempts';
            Cache::add($attemptsKey, 0, BusinessRules::TWO_FACTOR_CHALLENGE_TTL_SECONDS);

            // Troppi codici errati sulla stessa sfida: si annulla e si riparte dalla password.
            if (Cache::increment($attemptsKey) >= BusinessRules::TWO_FACTOR_MAX_ATTEMPTS) {
                Cache::forget(AccessTokens::challengeKey($command->challenge));
                Cache::forget($attemptsKey);
            }

            throw ValidationException::withMessages(['code' => trans('auth.two_factor_invalid_code')]);
        }
    }
}
