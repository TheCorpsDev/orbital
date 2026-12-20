<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Foundation\Application;
use App\Http\Middleware\ForceJsonResponse;
use App\Http\Middleware\SetLocaleMiddleware;
use Illuminate\Auth\AuthenticationException;
use App\Exceptions\GitHub\GitHubApiException;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;
use App\Exceptions\Auth\AccountNotAllowedException;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use App\Exceptions\GitHub\GitHubAppNotConfiguredException;
use App\Exceptions\GitHub\InstallationNotAllowedException;
use App\Http\Controllers\Api\V1\Health\LivenessController;
use App\Http\Controllers\Api\V1\Health\HealthCheckController;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__ . '/../routes/api.php',
        apiPrefix: 'api',
        web: __DIR__ . '/../routes/web.php',
        commands: __DIR__ . '/../routes/console.php',
        then: function (): void {
            // Readiness pubblica per monitor e deploy updater: verifica DB e Redis.
            Route::get('/healthz', HealthCheckController::class);
            Route::get('/up/live', LivenessController::class);
        },
    )
    // Tempo reale: autorizzazione dei canali privati con lo stesso token Bearer dell'API.
    ->withBroadcasting(__DIR__ . '/../routes/channels.php', [
        'prefix' => 'api/v1',
        'middleware' => ['api', 'auth:sanctum'],
    ])
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->api(prepend: [
            ForceJsonResponse::class,
            SetLocaleMiddleware::class,
        ]);

        // Dietro Nginx Proxy Manager l'IP del client arriva in X-Forwarded-For: l'elenco dei proxy fidati
        // sta in config/trustedproxy.php (letto dal middleware), qui si scelgono solo gli header.
        $middleware->trustProxies(headers: Request::HEADER_X_FORWARDED_FOR | Request::HEADER_X_FORWARDED_PROTO);

        $middleware->throttleApi();
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (NotFoundHttpException $e, Request $request) {
            if ($request->is('api/*')) {
                SetLocaleMiddleware::applyFrom($request);

                return response()->json([
                    'success' => false,
                    'message' => trans('common.resource_not_found'),
                ], Response::HTTP_NOT_FOUND);
            }
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => trans('common.unauthenticated'),
                ], Response::HTTP_UNAUTHORIZED);
            }
        });

        $exceptions->render(function (ValidationException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => trans('common.validation_failed'),
                    'errors' => $e->errors(),
                ], Response::HTTP_UNPROCESSABLE_ENTITY);
            }
        });

        $exceptions->render(function (AccessDeniedHttpException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => trans('common.forbidden'),
                ], Response::HTTP_FORBIDDEN);
            }
        });

        $exceptions->render(function (TooManyRequestsHttpException $e, Request $request) {
            if ($request->is('api/*')) {
                $retryAfter = (int) ($e->getHeaders()['Retry-After'] ?? 60);

                return response()->json([
                    'success' => false,
                    'message' => trans('common.too_many_requests', ['seconds' => $retryAfter]),
                ], Response::HTTP_TOO_MANY_REQUESTS, $e->getHeaders());
            }
        });
        // Errori di dominio GitHub: messaggio già localizzato nell'eccezione, codice HTTP dedicato.
        $domainErrors = [
            GitHubApiException::class => [Response::HTTP_BAD_GATEWAY, 'github.unreachable'],
            GitHubAppNotConfiguredException::class => [Response::HTTP_SERVICE_UNAVAILABLE, 'github.app_not_configured'],
            InstallationNotAllowedException::class => [Response::HTTP_FORBIDDEN, 'github.installation_not_allowed'],
            AccountNotAllowedException::class => [Response::HTTP_FORBIDDEN, 'common.forbidden'],
        ];

        foreach ($domainErrors as $class => [$status, $fallback]) {
            $exceptions->render(function (Throwable $e, Request $request) use ($class, $status, $fallback) {
                if ($e instanceof $class && $request->is('api/*')) {
                    return response()->json([
                        'success' => false,
                        'message' => $e->getMessage() !== '' ? $e->getMessage() : trans($fallback),
                    ], $status);
                }
            });
        }
    })->create();
