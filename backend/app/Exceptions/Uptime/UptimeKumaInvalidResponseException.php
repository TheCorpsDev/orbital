<?php

namespace App\Exceptions\Uptime;

use RuntimeException;

/**
 * All'indirizzo indicato non risponde /metrics di Uptime Kuma.
 */
class UptimeKumaInvalidResponseException extends RuntimeException {}
