<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Accetta solo le richieste del webhook Telegram con il segreto registrato (X-Telegram-Bot-Api-Secret-Token).
 */
class VerifyTelegramWebhookSecret
{
    /**
     * Confronta il segreto in tempo costante.
     *
     * @param Request $request Richiesta in arrivo.
     * @param Closure(Request): Response $next Prossimo middleware.
     *
     * @return Response
     */
    public function handle(Request $request, Closure $next): Response
    {
        $secret = (string) config('orbital.telegram.webhook_secret');
        $received = (string) $request->header('X-Telegram-Bot-Api-Secret-Token');

        if ($secret === '' || ! hash_equals($secret, $received)) {
            return response()->json(['success' => false, 'message' => trans('sync.invalid_signature')], Response::HTTP_UNAUTHORIZED);
        }

        return $next($request);
    }
}
