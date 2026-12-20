<?php

namespace App\Exceptions\GitHub;

use RuntimeException;

/**
 * L'installazione della GitHub App appartiene a un account fuori dall'allowlist.
 */
class InstallationNotAllowedException extends RuntimeException {}
