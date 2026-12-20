<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Support\DeviceName;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use App\Data\Auth\AuthTokenData;
use Illuminate\Http\JsonResponse;
use App\Data\Auth\CurrentUserData;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use Laravel\Sanctum\Contracts\HasApiTokens;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use Illuminate\Contracts\Auth\Authenticatable;
use App\Http\Requests\Api\V1\Auth\LoginRequest;
use App\Http\Resources\Api\V1\Auth\UserResource;
use App\Http\Resources\Api\V1\Auth\AuthTokenResource;
use App\Http\Resources\Api\V1\Auth\CurrentUserResource;
use App\CQRS\Domains\Auth\Commands\Logout\LogoutCommand;
use App\CQRS\Domains\Auth\Queries\ListSessions\ListSessionsQuery;
use App\CQRS\Domains\Auth\Queries\GetCurrentUser\GetCurrentUserQuery;
use App\CQRS\Domains\Auth\Commands\RevokeSession\RevokeSessionCommand;
use App\CQRS\Domains\Auth\Commands\LoginWithPassword\LoginWithPasswordCommand;
use App\CQRS\Domains\Auth\Commands\CompleteOnboarding\CompleteOnboardingCommand;

/**
 * Sessione dell'utente: login con password, utente corrente, fine del primo avvio e logout.
 */
class SessionController extends Controller
{
    use ApiResponse;

    /**
     * Accesso con email e password.
     *
     * @param LoginRequest $request Credenziali.
     *
     * @return JsonResponse
     */
    public function login(LoginRequest $request): JsonResponse
    {
        /** @var AuthTokenData $result */
        $result = CommandBus::dispatch(new LoginWithPasswordCommand(
            email: $request->validated('email'),
            password: $request->validated('password'),
            device: DeviceName::fromUserAgent($request->userAgent()),
        ));

        return $this->success(data: new AuthTokenResource($result), message: trans('auth.logged_in'));
    }

    /**
     * Utente corrente con lo stato della configurazione.
     *
     * @param Request $request Richiesta autenticata.
     *
     * @return JsonResponse
     */
    public function me(Request $request): JsonResponse
    {
        /** @var CurrentUserData $data */
        $data = QueryBus::dispatch(new GetCurrentUserQuery(userId: (int) $request->user()?->getAuthIdentifier()));

        return $this->success(data: new CurrentUserResource($data));
    }

    /**
     * Conclude il primo avvio.
     *
     * @param Request $request Richiesta autenticata.
     *
     * @return JsonResponse
     */
    public function completeOnboarding(Request $request): JsonResponse
    {
        $user = CommandBus::dispatch(new CompleteOnboardingCommand(userId: (int) $request->user()?->getAuthIdentifier()));

        return $this->success(data: new UserResource($user), message: trans('auth.onboarding_completed'));
    }

    /**
     * Revoca il token usato nella richiesta.
     *
     * @param Request $request Richiesta autenticata.
     *
     * @return JsonResponse
     */
    public function logout(Request $request): JsonResponse
    {
        /** @var HasApiTokens&Authenticatable $user */
        $user = $request->user();

        CommandBus::dispatch(new LogoutCommand(
            userId: (int) $user->getAuthIdentifier(),
            tokenId: (int) $user->currentAccessToken()->getKey(),
        ));

        return $this->success(message: trans('auth.logged_out'));
    }

    /**
     * Revoca tutti i token dell'utente (Esci ovunque).
     *
     * @param Request $request Richiesta autenticata.
     *
     * @return JsonResponse
     */
    public function logoutEverywhere(Request $request): JsonResponse
    {
        /** @var HasApiTokens&Authenticatable $user */
        $user = $request->user();

        CommandBus::dispatch(new LogoutCommand(
            userId: (int) $user->getAuthIdentifier(),
            tokenId: (int) $user->currentAccessToken()->getKey(),
            everywhere: true,
        ));

        return $this->success(message: trans('auth.logged_out_everywhere'));
    }

    /**
     * Sessioni attive (un token per dispositivo).
     *
     * @param Request $request Richiesta autenticata.
     *
     * @return JsonResponse
     */
    public function sessions(Request $request): JsonResponse
    {
        /** @var HasApiTokens&Authenticatable $user */
        $user = $request->user();

        return $this->success(data: QueryBus::dispatch(new ListSessionsQuery(
            userId: (int) $user->getAuthIdentifier(),
            currentTokenId: (int) $user->currentAccessToken()->getKey(),
        )));
    }

    /**
     * Chiude la sessione di un altro dispositivo.
     *
     * @param Request $request Richiesta autenticata.
     * @param int $session Identificativo del token.
     *
     * @return JsonResponse
     */
    public function revokeSession(Request $request, int $session): JsonResponse
    {
        CommandBus::dispatch(new RevokeSessionCommand(userId: (int) $request->user()?->getAuthIdentifier(), tokenId: $session));

        return $this->success(message: trans('auth.session_revoked'));
    }
}
