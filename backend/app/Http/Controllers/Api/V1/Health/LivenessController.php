<?php

namespace App\Http\Controllers\Api\V1\Health;

use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;

/**
 * Controller di liveness: conferma che il processo applicativo risponde.
 *
 * Non verifica alcuna dipendenza esterna, così un orchestratore può decidere se
 * riavviare il container indipendentemente da database e Redis.
 */
class LivenessController extends Controller
{
    use ApiResponse;

    /**
     * Restituisce esito positivo se l'applicazione è in esecuzione e in grado di rispondere.
     *
     * @return JsonResponse
     */
    public function __invoke(): JsonResponse
    {
        return $this->success(message: trans('common.health_alive'));
    }
}
