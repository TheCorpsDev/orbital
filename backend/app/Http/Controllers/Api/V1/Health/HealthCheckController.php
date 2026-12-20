<?php

namespace App\Http\Controllers\Api\V1\Health;

use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use App\Data\Health\HealthStatusData;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use Symfony\Component\HttpFoundation\Response;
use App\CQRS\Domains\Health\Queries\CheckHealth\CheckHealthQuery;

/**
 * Controller di readiness: verifica i servizi dipendenti e decide se l'app può servire traffico.
 */
class HealthCheckController extends Controller
{
    use ApiResponse;

    /**
     * Verifica lo stato di readiness dei servizi dipendenti e restituisce il risultato aggregato.
     *
     * @return JsonResponse
     */
    public function __invoke(): JsonResponse
    {
        /** @var HealthStatusData $healthStatus */
        $healthStatus = QueryBus::dispatch(new CheckHealthQuery);

        $serviceChecks = [
            'database' => $healthStatus->dbStatus->value,
            'redis' => $healthStatus->redisStatus->value,
        ];

        if (! $healthStatus->isHealthy) {
            return response()->json([
                'success' => false,
                'message' => trans('common.health_error'),
                'data' => $serviceChecks,
            ], Response::HTTP_SERVICE_UNAVAILABLE);
        }

        return $this->success(data: $serviceChecks, message: trans('common.health_ok'));
    }
}
