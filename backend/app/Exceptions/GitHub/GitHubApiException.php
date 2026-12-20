<?php

namespace App\Exceptions\GitHub;

use RuntimeException;

/**
 * Errore nella comunicazione con l'API GitHub (rete, autenticazione o risposta inattesa).
 */
class GitHubApiException extends RuntimeException {}
