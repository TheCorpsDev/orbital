<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;

/**
 * Middleware che imposta la locale dell'applicazione in base all'header Accept-Language della richiesta.
 */
class SetLocaleMiddleware
{
    private const SUPPORTED = ['it', 'en'];

    /**
     * Determina la locale supportata dall'header Accept-Language e la applica all'applicazione.
     *
     * @param Request $request Richiesta HTTP in ingresso.
     * @param Closure $next    Prossimo handler nella catena middleware.
     *
     * @return Response
     */
    public function handle(Request $request, Closure $next): Response
    {
        self::applyFrom($request);

        return $next($request);
    }

    /**
     * Applica la locale ricavata dall'header Accept-Language. Usato anche dal
     * renderer delle eccezioni, che può scattare prima dei middleware di rotta
     * (es. 404 su rotta inesistente).
     *
     * @param Request $request Richiesta HTTP in ingresso.
     *
     * @return void
     */
    public static function applyFrom(Request $request): void
    {
        $header = $request->header('Accept-Language');

        if ($header !== null) {
            $lang = strtolower(substr($header, 0, 2));
            $locale = in_array($lang, self::SUPPORTED, true) ? $lang : config('app.locale', 'it');
            App::setLocale($locale);
        }
    }
}
