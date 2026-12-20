<?php

namespace App\Http\Controllers\Api\V1\Realtime;

use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use App\CQRS\Domains\Realtime\Queries\GetRealtimeConfig\GetRealtimeConfigQuery;

/**
 * Parametri del tempo reale (WebSocket Reverb) per il frontend.
 */
class RealtimeController extends Controller
{
    use ApiResponse;

    /**
     * Dice se il tempo reale è attivo e come collegarsi.
     *
     * @return JsonResponse
     */
    public function __invoke(): JsonResponse
    {
        return $this->success(data: QueryBus::dispatch(new GetRealtimeConfigQuery));
    }
}
