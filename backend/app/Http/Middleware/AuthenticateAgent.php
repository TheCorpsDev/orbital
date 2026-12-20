<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Support\Agents\AgentTokens;
use App\Support\Agents\AgentContext;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Riconosce l'agente dalla chiave nell'intestazione «Authorization: Bearer orb_…» e agisce come il suo utente.
 */
class AuthenticateAgent
{
    /**
     * Verifica la chiave; senza una chiave valida risponde 401.
     *
     * @param Request $request Richiesta in arrivo.
     * @param Closure(Request): Response $next Prossimo middleware.
     *
     * @return Response
     */
    public function handle(Request $request, Closure $next): Response
    {
        $token = AgentTokens::resolve((string) $request->bearerToken());

        if ($token === null) {
            return response()->json(
                ['success' => false, 'message' => trans('agents.unauthenticated')],
                Response::HTTP_UNAUTHORIZED,
                ['WWW-Authenticate' => 'Bearer'],
            );
        }

        Auth::setUser($token->user);
        AgentContext::set($request, $token);

        return $next($request);
    }
}
