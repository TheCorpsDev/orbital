<?php

namespace App\Exceptions\AI;

use RuntimeException;

/**
 * Groq ha rifiutato la chiave (401): revocata o copiata male.
 */
class InvalidGroqKeyException extends RuntimeException {}
