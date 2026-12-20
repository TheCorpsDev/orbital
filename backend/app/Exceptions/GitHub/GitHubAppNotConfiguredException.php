<?php

namespace App\Exceptions\GitHub;

use RuntimeException;

/**
 * La GitHub App non è configurata: mancano ID, slug o chiave privata nel file .env.
 */
class GitHubAppNotConfiguredException extends RuntimeException {}
