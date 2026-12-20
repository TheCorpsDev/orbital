<?php

namespace App\CQRS\Domains\Auth\Support;

use PragmaRX\Google2FA\Google2FA;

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
        return (bool) (new Google2FA)->verifyKey($secret, preg_replace('/\D/', '', $code) ?? '', self::WINDOW);
    }
}
