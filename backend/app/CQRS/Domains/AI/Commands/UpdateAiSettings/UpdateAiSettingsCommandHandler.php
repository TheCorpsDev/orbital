<?php

namespace App\CQRS\Domains\AI\Commands\UpdateAiSettings;

use App\Models\AiSetting;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Salva le preferenze dell'assistente vocale.
 */
class UpdateAiSettingsCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param UpdateAiSettingsCommand $command Utente e modifiche.
     *
     * @return AiSetting
     */
    public function handle(UpdateAiSettingsCommand $command): AiSetting
    {
        $settings = AiSetting::forUser($command->userId);
        $settings->update($command->changes);

        return $settings;
    }
}
