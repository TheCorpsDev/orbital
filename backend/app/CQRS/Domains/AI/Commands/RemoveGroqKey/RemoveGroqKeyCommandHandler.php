<?php

namespace App\CQRS\Domains\AI\Commands\RemoveGroqKey;

use App\Models\AiSetting;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Svuota chiave, cifre visibili e data di verifica.
 */
class RemoveGroqKeyCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param RemoveGroqKeyCommand $command Utente.
     *
     * @return AiSetting
     */
    public function handle(RemoveGroqKeyCommand $command): AiSetting
    {
        $settings = AiSetting::forUser($command->userId);
        $settings->update(['groq_api_key' => null, 'groq_key_last4' => null, 'groq_key_verified_at' => null]);

        return $settings;
    }
}
