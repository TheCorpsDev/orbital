<?php

namespace App\Http\Controllers\Api\V1\Settings;

use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Requests\Api\V1\Settings\UpdateSettingsRequest;
use App\CQRS\Domains\Settings\Queries\GetSettings\GetSettingsQuery;
use App\CQRS\Domains\Settings\Commands\UpdateSettings\UpdateSettingsCommand;

/**
 * Impostazioni globali dell'istanza.
 */
class SettingsController extends Controller
{
    use ApiResponse;

    /**
     * Impostazioni correnti.
     *
     * @return JsonResponse
     */
    public function show(): JsonResponse
    {
        return $this->success(data: QueryBus::dispatch(new GetSettingsQuery));
    }

    /**
     * Aggiorna le impostazioni.
     *
     * @param UpdateSettingsRequest $request Modifiche.
     *
     * @return JsonResponse
     */
    public function update(UpdateSettingsRequest $request): JsonResponse
    {
        $interval = $request->validated('sync_interval_minutes');

        CommandBus::dispatch(new UpdateSettingsCommand(
            syncIntervalMinutes: $interval !== null ? (int) $interval : null,
        ));

        return $this->success(data: QueryBus::dispatch(new GetSettingsQuery), message: trans('sync.settings_saved'));
    }
}
