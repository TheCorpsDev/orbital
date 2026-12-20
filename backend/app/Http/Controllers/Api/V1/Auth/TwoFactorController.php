<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Resources\Api\V1\Auth\AuthTokenResource;
use App\Http\Requests\Api\V1\Auth\TwoFactorCodeRequest;
use App\CQRS\Domains\Auth\Commands\SetupTwoFactor\SetupTwoFactorCommand;
use App\CQRS\Domains\Auth\Commands\ConfirmTwoFactor\ConfirmTwoFactorCommand;
use App\CQRS\Domains\Auth\Commands\DisableTwoFactor\DisableTwoFactorCommand;
use App\CQRS\Domains\Auth\Commands\CompleteTwoFactorChallenge\CompleteTwoFactorChallengeCommand;

/**
 * Verifica in due passaggi: attivazione, conferma, disattivazione e secondo passo dell'accesso.
 */
class TwoFactorController extends Controller
{
    use ApiResponse;

    /**
     * Genera il segreto e l'URL del QR.
     *
     * @param Request $request Richiesta autenticata.
     *
     * @return JsonResponse
     */
    public function setup(Request $request): JsonResponse
    {
        return $this->success(data: CommandBus::dispatch(new SetupTwoFactorCommand(userId: (int) $request->user()?->getAuthIdentifier())));
    }

    /**
     * Conferma con il primo codice e attiva.
     *
     * @param TwoFactorCodeRequest $request Codice.
     *
     * @return JsonResponse
     */
    public function confirm(TwoFactorCodeRequest $request): JsonResponse
    {
        CommandBus::dispatch(new ConfirmTwoFactorCommand(userId: (int) $request->user()?->getAuthIdentifier(), code: (string) $request->validated('code')));

        return $this->success(message: trans('auth.two_factor_enabled'));
    }

    /**
     * Disattiva con un codice valido.
     *
     * @param TwoFactorCodeRequest $request Codice.
     *
     * @return JsonResponse
     */
    public function disable(TwoFactorCodeRequest $request): JsonResponse
    {
        CommandBus::dispatch(new DisableTwoFactorCommand(userId: (int) $request->user()?->getAuthIdentifier(), code: (string) $request->validated('code')));

        return $this->success(message: trans('auth.two_factor_disabled'));
    }

    /**
     * Secondo passo dell'accesso.
     *
     * @param TwoFactorCodeRequest $request Sfida e codice.
     *
     * @return JsonResponse
     */
    public function challenge(TwoFactorCodeRequest $request): JsonResponse
    {
        $result = CommandBus::dispatch(new CompleteTwoFactorChallengeCommand(
            challenge: (string) $request->validated('challenge'),
            code: (string) $request->validated('code'),
        ));

        return $this->success(data: new AuthTokenResource($result), message: trans('auth.logged_in'));
    }
}
