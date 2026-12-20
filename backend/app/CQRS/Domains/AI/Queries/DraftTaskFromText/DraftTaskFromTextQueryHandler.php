<?php

namespace App\CQRS\Domains\AI\Queries\DraftTaskFromText;

use App\Models\AiSetting;
use App\Support\AI\TaskDraftBuilder;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Compila la bozza con l'AI dell'utente; senza AI il testo finisce nella descrizione.
 */
class DraftTaskFromTextQueryHandler implements QueryHandlerInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param TaskDraftBuilder $builder Compilazione della bozza.
     */
    public function __construct(
        private TaskDraftBuilder $builder,
    ) {}

    /**
     * Esegue la query.
     *
     * @param DraftTaskFromTextQuery $query Utente e testo.
     *
     * @return array<string, mixed>
     */
    public function handle(DraftTaskFromTextQuery $query): array
    {
        return $this->builder->build(AiSetting::forUser($query->userId), $query->text);
    }
}
