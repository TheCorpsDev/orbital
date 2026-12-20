<?php

namespace App\CQRS\Domains\AI\Queries\DraftTaskFromAudio;

use Illuminate\Http\UploadedFile;
use App\CQRS\Contracts\Attributes\Sensitive;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query che trascrive un audio registrato nell'app (browser senza dettatura) e ne fa una bozza di task.
 */
#[QueryHandler(DraftTaskFromAudioQueryHandler::class)]
#[QueryValidator(DraftTaskFromAudioQueryValidator::class)]
readonly class DraftTaskFromAudioQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente (la sua chiave Groq).
     * @param UploadedFile $audio Registrazione (esclusa dal log).
     * @param string|null $hint Testo del riconoscimento del browser, usato se Groq non trascrive (escluso dal log).
     */
    public function __construct(
        public int $userId,
        #[Sensitive] public UploadedFile $audio,
        #[Sensitive] public ?string $hint = null,
    ) {}
}
