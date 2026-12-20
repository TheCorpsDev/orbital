<?php

namespace App\Providers;

use App\Support\RateLimits;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use App\Support\BusinessRules;
use App\Support\Agents\AgentContext;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\ServiceProvider;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Support\Facades\RateLimiter;

/**
 * Registra i servizi applicativi e configura il comportamento globale dell'app.
 */
class AppServiceProvider extends ServiceProvider
{
    /**
     * Registra i servizi nel container.
     *
     * @return void
     */
    public function register(): void
    {
        //
    }

    /**
     * Configura i servizi dopo la registrazione: date immutabili e limitatori di frequenza.
     *
     * @return void
     */
    public function boot(): void
    {
        Date::use(CarbonImmutable::class);

        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(RateLimits::API_PER_MINUTE)
            ->by($request->user()?->getAuthIdentifier() ?: $request->ip()));

        RateLimiter::for('login', fn (Request $request) => Limit::perMinute(BusinessRules::LOGIN_ATTEMPTS_PER_MINUTE)
            ->by($request->ip()));

        // Assistente vocale: pochi tentativi di chiave (ognuno chiama Groq) e dettature per utente.
        RateLimiter::for('groq-key', fn (Request $request) => Limit::perMinute(BusinessRules::GROQ_KEY_ATTEMPTS_PER_MINUTE)
            ->by($request->user()?->getAuthIdentifier() ?: $request->ip()));
        // Uptime Kuma: salvataggio del collegamento e «Prova ora» chiamano un server esterno.
        RateLimiter::for('uptime-kuma', fn (Request $request) => Limit::perMinute(BusinessRules::UPTIME_KUMA_ATTEMPTS_PER_MINUTE)
            ->by($request->user()?->getAuthIdentifier() ?: $request->ip()));
        // Server MCP: chiamate per chiave dell'agente.
        RateLimiter::for('mcp', fn (Request $request) => Limit::perMinute(BusinessRules::MCP_CALLS_PER_MINUTE)
            ->by('agent:' . (AgentContext::tokenId() ?? $request->ip())));
        RateLimiter::for('dictation', fn (Request $request) => Limit::perMinute(BusinessRules::DICTATIONS_PER_MINUTE)
            ->by($request->user()?->getAuthIdentifier() ?: $request->ip()));
    }
}
