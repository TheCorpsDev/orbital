<?php

namespace App\CQRS\Domains\Settings\Commands\UpdateSettings;

use App\Models\Setting;
use App\Support\BusinessRules;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Salva le impostazioni globali.
 */
class UpdateSettingsCommandHandler implements CommandHandlerInterface
{
    /**
     * Applica le modifiche.
     *
     * @param UpdateSettingsCommand $command Modifiche.
     *
     * @return void
     */
    public function handle(UpdateSettingsCommand $command): void
    {
        if ($command->syncIntervalMinutes !== null) {
            Setting::write(BusinessRules::SETTING_SYNC_INTERVAL, $command->syncIntervalMinutes);
        }
    }
}
