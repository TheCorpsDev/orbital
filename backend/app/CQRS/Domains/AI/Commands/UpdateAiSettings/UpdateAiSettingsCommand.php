<?php

namespace App\CQRS\Domains\AI\Commands\UpdateAiSettings;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che cambia le preferenze dell'assistente vocale.
 */
#[CommandHandler(UpdateAiSettingsCommandHandler::class)]
readonly class UpdateAiSettingsCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente.
     * @param array{voice_enabled?: bool, voice_in_app?: bool, voice_in_telegram?: bool, voice_language?: string} $changes Modifiche.
     */
    public function __construct(
        public int $userId,
        public array $changes,
    ) {}
}
