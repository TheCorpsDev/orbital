<?php

namespace App\Exceptions\Auth;

use RuntimeException;

/**
 * Il login con GitHub non è andato a buon fine (state scaduto, codice rifiutato o GitHub irraggiungibile).
 */
class GitHubLoginFailedException extends RuntimeException {}
