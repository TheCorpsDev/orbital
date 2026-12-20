<?php

namespace App\Exceptions\Uptime;

use RuntimeException;

/**
 * Uptime Kuma ha rifiutato la chiave API.
 */
class UptimeKumaUnauthorizedException extends RuntimeException {}
