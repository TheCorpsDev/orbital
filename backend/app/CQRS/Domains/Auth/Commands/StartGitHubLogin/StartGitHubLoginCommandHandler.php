<?php

namespace App\CQRS\Domains\Auth\Commands\StartGitHubLogin;

use Illuminate\Support\Str;
use App\Support\BusinessRules;
use Illuminate\Support\Facades\Cache;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\AbstractProvider;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Genera lo state monouso, lo salva in cache e costruisce l'URL di autorizzazione GitHub.
 *
 * Il flusso è stateless (API senza sessione): lo state viene verificato al callback
 * confrontandolo con quello in cache, che viene poi eliminato.
 */
class StartGitHubLoginCommandHandler implements CommandHandlerInterface
{
    /**
     * Prepara il redirect verso la pagina di autorizzazione di GitHub.
     *
     * @param StartGitHubLoginCommand $command Comando senza parametri.
     *
     * @return string URL di autorizzazione GitHub.
     */
    public function handle(StartGitHubLoginCommand $command): string
    {
        $state = Str::random(BusinessRules::TOKEN_LENGTH);

        Cache::put("auth:github-state:{$state}", true, BusinessRules::OAUTH_STATE_TTL_SECONDS);

        /** @var AbstractProvider $driver */
        $driver = Socialite::driver('github');

        return $driver->stateless()
            ->scopes(['read:user', 'user:email'])
            ->with(['state' => $state])
            ->redirect()
            ->getTargetUrl();
    }
}
