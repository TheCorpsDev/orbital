<?php

namespace App\CQRS\Domains\Auth\Support;

use App\Models\User;
use Illuminate\Support\Str;
use App\Support\BusinessRules;
use App\Data\Auth\AuthTokenData;
use Illuminate\Support\Facades\Cache;

/**
 * Emissione dei token di accesso: con la verifica in due passaggi attiva restituisce
 * prima una sfida da completare con il codice dell'app di autenticazione.
 */
final class AccessTokens
{
    /**
     * Token per l'utente, o sfida 2FA se attiva.
     *
     * @param User $user Utente che accede.
     * @param string|null $device Nome del dispositivo (mostrato in Sessioni attive).
     * @param bool $twoFactorPassed True quando il codice 2FA è già stato verificato.
     *
     * @return AuthTokenData
     */
    public static function issue(User $user, ?string $device, bool $twoFactorPassed = false): AuthTokenData
    {
        if ($user->hasTwoFactor() && ! $twoFactorPassed) {
            $challenge = Str::random(BusinessRules::TOKEN_LENGTH);
            Cache::put(self::challengeKey($challenge), ['user_id' => $user->id, 'device' => $device], BusinessRules::TWO_FACTOR_CHALLENGE_TTL_SECONDS);

            return new AuthTokenData(token: null, user: $user, twoFactorChallenge: $challenge);
        }

        $token = $user->createToken(
            $device ?: 'Orbital',
            ['*'],
            now()->addMinutes(BusinessRules::ACCESS_TOKEN_TTL_MINUTES),
        )->plainTextToken;

        return new AuthTokenData(token: $token, user: $user);
    }

    /**
     * Chiave di cache di una sfida 2FA.
     *
     * @param string $challenge Sfida.
     *
     * @return string
     */
    public static function challengeKey(string $challenge): string
    {
        return "auth:2fa-challenge:{$challenge}";
    }
}
