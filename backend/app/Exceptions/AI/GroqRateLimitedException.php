<?php

namespace App\Exceptions\AI;

use RuntimeException;

/**
 * Groq ha risposto 429: limite gratuito raggiunto per ora (nessun addebito, si riprova più tardi).
 */
class GroqRateLimitedException extends RuntimeException {}
