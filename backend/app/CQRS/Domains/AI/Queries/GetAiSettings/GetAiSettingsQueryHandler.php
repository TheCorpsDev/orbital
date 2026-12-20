<?php

namespace App\CQRS\Domains\AI\Queries\GetAiSettings;

use App\Models\AiSetting;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Restituisce le impostazioni AI, create con i valori predefiniti al primo accesso.
 */
class GetAiSettingsQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param GetAiSettingsQuery $query Utente.
     *
     * @return AiSetting
     */
    public function handle(GetAiSettingsQuery $query): AiSetting
    {
        return AiSetting::forUser($query->userId);
    }
}
