<?php

namespace App\CQRS\Domains\AI\Queries\DraftTaskFromText;

use App\CQRS\Contracts\Attributes\Sensitive;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query che trasforma un testo dettato nell'app in una bozza di task (nulla viene salvato).
 */
#[QueryHandler(DraftTaskFromTextQueryHandler::class)]
readonly class DraftTaskFromTextQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente (la sua chiave Groq).
     * @param string $text Testo dettato (escluso dal log).
     */
    public function __construct(
        public int $userId,
        #[Sensitive] public string $text,
    ) {}
}
