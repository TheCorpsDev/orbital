<?php

namespace App\Exceptions\Uptime;

use RuntimeException;

/**
 * Uptime Kuma non risponde o non è raggiungibile all'indirizzo indicato.
 */
class UptimeKumaUnreachableException extends RuntimeException {}
