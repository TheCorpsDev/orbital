<?php

namespace App\CQRS\Domains\Auth\Support;

use App\Support\BusinessRules;
use PragmaRX\Google2FA\Google2FA;
use Illuminate\Support\Facades\Cache;

/**
 * Codici TOTP dell'app di autenticazione (Google Authenticator, 1Password…).
 */
final class TwoFactor
{
    /** Passi di 30 secondi tollerati prima e dopo (orologi non allineati). */
    private const int WINDOW = 1;

    /**
     * Nuovo segreto in base32.
     *
     * @return string
     */
    public static function secret(): string
    {
        return (new Google2FA)->generateSecretKey();
    }

    /**
     * URL otpauth da mostrare come QR.
     *
     * @param string $account Nome dell'account (login GitHub o email).
     * @param string $secret Segreto.
     *
     * @return string
     */
    public static function otpauthUrl(string $account, string $secret): string
    {
        return (new Google2FA)->getQRCodeUrl((string) config('app.name', 'Orbital'), $account, $secret);
    }

    /**
     * Il codice è valido per il segreto?
     *
     * @param string $secret Segreto.
     * @param string $code Codice a 6 cifre.
     *
     * @return bool
     */
    public static function verify(string $secret, string $code): bool
    {
        return (bool) (new Google2FA)->verifyKey($secret, self::digits($code), self::WINDOW);
    }

    /**
     * Il codice è valido e non è ancora stato usato? Se sì lo segna come usato: un codice intercettato
     * mentre l'utente accede non apre una seconda sessione.
     *
     * @param int $userId Utente che presenta il codice.
     * @param string $secret Segreto.
     * @param string $code Codice a 6 cifre.
     *
     * @return bool
     */
    public static function verifyOnce(int $userId, string $secret, string $code): bool
    {
        return self::verify($secret, $code)
            && Cache::add('auth:2fa-used:' . $userId . ':' . self::digits($code), true, BusinessRules::TWO_FACTOR_CODE_REUSE_SECONDS);
    }

    /**
     * Solo le cifre del codice (le app lo mostrano spesso con uno spazio in mezzo).
     *
     * @param string $code Codice digitato.
     *
     * @return string
     */
    private static function digits(string $code): string
    {
        return preg_replace('/\D/', '', $code) ?? '';
    }
}
