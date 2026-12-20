<?php

namespace App\Data\Auth;

use App\Models\User;

/**
 * Esito di un accesso riuscito: token Sanctum in chiaro e utente autenticato.
 */
readonly class AuthTokenData
{
    /**
     * Crea una nuova istanza.
     *
     * @param string|null $token Token di accesso da inviare come Bearer; null se serve il codice 2FA.
     * @param User $user Utente autenticato.
     * @param string|null $twoFactorChallenge Sfida da completare con il codice dell'app di autenticazione.
     */
    public function __construct(
        public ?string $token,
        public User $user,
        public ?string $twoFactorChallenge = null,
    ) {}
}
