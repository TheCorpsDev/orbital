<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Support\DeviceName;
use App\Traits\ApiResponse;
use App\Data\Auth\AuthTokenData;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Exceptions\Auth\AccountNotAllowedException;
use App\Exceptions\Auth\GitHubLoginFailedException;
use App\Http\Resources\Api\V1\Auth\AuthTokenResource;
use App\Http\Requests\Api\V1\Auth\GitHubCallbackRequest;
use App\Http\Requests\Api\V1\Auth\ExchangeLoginCodeRequest;
use App\CQRS\Domains\Auth\Commands\StartGitHubLogin\StartGitHubLoginCommand;
use App\CQRS\Domains\Auth\Commands\ExchangeLoginCode\ExchangeLoginCodeCommand;
use App\CQRS\Domains\Auth\Commands\CompleteGitHubLogin\CompleteGitHubLoginCommand;

/**
 * Login con GitHub in tre passi: URL di autorizzazione, callback dal browser,
 * scambio del codice monouso con il token di accesso.
 */
class GitHubLoginController extends Controller
{
    use ApiResponse;

    /**
     * Restituisce l'URL a cui il frontend deve mandare il browser.
     *
     * @return JsonResponse
     */
    public function redirect(): JsonResponse
    {
        $url = CommandBus::dispatch(new StartGitHubLoginCommand);

        return $this->success(data: ['url' => $url]);
    }

    /**
     * Riceve il ritorno da GitHub e rimanda al frontend con un codice monouso o un errore.
     *
     * @param GitHubCallbackRequest $request Parametri restituiti da GitHub.
     *
     * @return RedirectResponse
     */
    public function callback(GitHubCallbackRequest $request): RedirectResponse
    {
        $target = rtrim((string) config('app.frontend_url'), '/') . '/accesso/github';
        $code = $request->validated('code');
        $state = $request->validated('state');

        if (! is_string($code) || ! is_string($state) || $code === '' || $state === '') {
            return redirect()->away($target . '?errore=annullato');
        }

        try {
            $loginCode = CommandBus::dispatch(new CompleteGitHubLoginCommand(code: $code, state: $state));
        } catch (AccountNotAllowedException) {
            return redirect()->away($target . '?errore=non_autorizzato');
        } catch (GitHubLoginFailedException) {
            return redirect()->away($target . '?errore=fallito');
        }

        return redirect()->away($target . '?codice=' . urlencode($loginCode));
    }

    /**
     * Scambia il codice monouso con il token di accesso.
     *
     * @param ExchangeLoginCodeRequest $request Codice ricevuto dal frontend.
     *
     * @return JsonResponse
     */
    public function exchange(ExchangeLoginCodeRequest $request): JsonResponse
    {
        /** @var AuthTokenData $result */
        $result = CommandBus::dispatch(new ExchangeLoginCodeCommand(
            code: $request->validated('code'),
            device: DeviceName::fromUserAgent($request->userAgent()),
        ));

        return $this->success(data: new AuthTokenResource($result), message: trans('auth.logged_in'));
    }
}
