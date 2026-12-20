<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Accetta solo webhook firmati da GitHub con il segreto configurato (X-Hub-Signature-256).
 */
class VerifyGitHubWebhookSignature
{
    /**
     * Verifica la firma HMAC SHA-256 del corpo della richiesta.
     *
     * @param Request $request Richiesta in arrivo.
     * @param Closure(Request): Response $next Prossimo middleware.
     *
     * @return Response
     */
    public function handle(Request $request, Closure $next): Response
    {
        $secret = (string) config('github.app.webhook_secret');
        $signature = (string) $request->header('X-Hub-Signature-256');
        $expected = 'sha256=' . hash_hmac('sha256', $request->getContent(), $secret);

        if ($secret === '' || ! hash_equals($expected, $signature)) {
            return response()->json([
                'success' => false,
                'message' => trans('sync.invalid_signature'),
            ], Response::HTTP_UNAUTHORIZED);
        }

        return $next($request);
    }
}
