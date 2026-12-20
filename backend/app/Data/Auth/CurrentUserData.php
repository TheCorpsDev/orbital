<?php

namespace App\Data\Auth;

use App\Models\User;

/**
 * Utente corrente con lo stato del primo avvio, usato dal frontend per decidere la schermata iniziale.
 */
readonly class CurrentUserData
{
    /**
     * Crea una nuova istanza.
     *
     * @param User $user Utente autenticato.
     * @param bool $hasInstallation Indica se la GitHub App è già collegata.
     * @param int $followedRepositoriesCount Numero di repository seguiti.
     * @param int $groupsCount Numero di insiemi creati.
     */
    public function __construct(
        public User $user,
        public bool $hasInstallation,
        public int $followedRepositoriesCount,
        public int $groupsCount,
    ) {}
}
