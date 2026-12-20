<?php

namespace App\CQRS\Domains\AI\Commands\SaveGroqKey;

use App\Models\AiSetting;
use App\Support\AI\GroqClient;
use App\Exceptions\AI\InvalidGroqKeyException;
use Illuminate\Validation\ValidationException;
use App\Exceptions\AI\GroqRateLimitedException;
use App\Exceptions\AI\GroqUnavailableException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Prova la chiave su Groq e la salva solo se viene accettata; un 429 vale come accettata (la chiave è valida).
 */
class SaveGroqKeyCommandHandler implements CommandHandlerInterface
{
    /** Cifre finali della chiave mostrate nelle impostazioni. */
    private const int VISIBLE_DIGITS = 4;

    /**
     * Crea una nuova istanza.
     *
     * @param GroqClient $groq Client di Groq.
     */
    public function __construct(
        private GroqClient $groq,
    ) {}

    /**
     * Esegue il comando.
     *
     * @param SaveGroqKeyCommand $command Utente e chiave.
     *
     * @return AiSetting
     */
    public function handle(SaveGroqKeyCommand $command): AiSetting
    {
        try {
            $this->groq->verify($command->key);
        } catch (GroqRateLimitedException) {
            // Limite raggiunto: Groq ha comunque riconosciuto la chiave.
        } catch (InvalidGroqKeyException) {
            throw ValidationException::withMessages(['key' => trans('ai.key_invalid')]);
        } catch (GroqUnavailableException) {
            throw ValidationException::withMessages(['key' => trans('ai.unreachable')]);
        }

        $settings = AiSetting::forUser($command->userId);
        $settings->update([
            'groq_api_key' => $command->key,
            'groq_key_last4' => substr($command->key, -self::VISIBLE_DIGITS),
            'groq_key_verified_at' => now(),
        ]);

        return $settings;
    }
}
