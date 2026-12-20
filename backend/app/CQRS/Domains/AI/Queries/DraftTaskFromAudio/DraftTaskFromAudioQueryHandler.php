<?php

namespace App\CQRS\Domains\AI\Queries\DraftTaskFromAudio;

use App\Models\AiSetting;
use App\Support\AI\GroqClient;
use App\Support\AI\Vocabulary;
use App\Support\AI\TaskDraftBuilder;
use App\Exceptions\AI\InvalidGroqKeyException;
use Illuminate\Validation\ValidationException;
use App\Exceptions\AI\GroqRateLimitedException;
use App\Exceptions\AI\GroqUnavailableException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Trascrive con Whisper e compila la bozza.
 */
class DraftTaskFromAudioQueryHandler implements QueryHandlerInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param GroqClient $groq Client di Groq.
     * @param TaskDraftBuilder $builder Compilazione della bozza.
     */
    public function __construct(
        private GroqClient $groq,
        private TaskDraftBuilder $builder,
    ) {}

    /**
     * Esegue la query.
     *
     * @param DraftTaskFromAudioQuery $query Utente e audio.
     *
     * @return array<string, mixed>
     */
    public function handle(DraftTaskFromAudioQuery $query): array
    {
        $settings = AiSetting::forUser($query->userId);
        $audio = $query->audio;

        $hint = trim((string) $query->hint);

        try {
            $text = $this->groq->transcribe((string) $settings->groq_api_key, (string) $audio->get(), $audio->getClientOriginalName() ?: 'audio.webm', $settings->voice_language, Vocabulary::whisperPrompt());
        } catch (GroqRateLimitedException|GroqUnavailableException|InvalidGroqKeyException $e) {
            // C'è il testo dettato nel browser: si continua con quello (la bozza dirà perché l'AI manca).
            if ($hint !== '') {
                return $this->builder->build($settings, $hint);
            }

            throw ValidationException::withMessages(['audio' => trans($e instanceof InvalidGroqKeyException ? 'ai.key_invalid' : ($e instanceof GroqRateLimitedException ? 'ai.reasons.rate_limited' : 'ai.unreachable'))]);
        }

        if ($text === '' && $hint !== '') {
            $text = $hint;
        }

        if ($text === '') {
            throw ValidationException::withMessages(['audio' => trans('ai.not_understood')]);
        }

        return $this->builder->build($settings, $text);
    }
}
