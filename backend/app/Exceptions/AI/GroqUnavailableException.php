<?php

namespace App\Exceptions\AI;

use RuntimeException;

/**
 * Groq non risponde o restituisce un errore inatteso.
 */
class GroqUnavailableException extends RuntimeException {}
