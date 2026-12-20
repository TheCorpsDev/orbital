<?php

namespace App\CQRS\Domains\Settings\Queries\GetSettings;

use App\Models\Setting;
use App\Support\BusinessRules;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Legge le impostazioni con i valori predefiniti.
 */
class GetSettingsQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param GetSettingsQuery $query Query senza parametri.
     *
     * @return array<string, mixed>
     */
    public function handle(GetSettingsQuery $query): array
    {
        return [
            'sync_interval_minutes' => (int) Setting::read(BusinessRules::SETTING_SYNC_INTERVAL, BusinessRules::DEFAULT_SYNC_INTERVAL_MINUTES),
        ];
    }
}
