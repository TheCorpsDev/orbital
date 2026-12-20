<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Middleware che forza l'header Accept: application/json su tutte le richieste API.
 */
class ForceJsonResponse
{
    /**
     * Imposta l'header Accept a application/json prima di passare la richiesta al successivo handler.
     *
     * @param Request $request Richiesta HTTP in ingresso.
     * @param Closure $next    Prossimo handler nella catena middleware.
     *
     * @return Response
     */
    public function handle(Request $request, Closure $next): Response
    {
        $request->headers->set('Accept', 'application/json');

        return $next($request);
    }
}
