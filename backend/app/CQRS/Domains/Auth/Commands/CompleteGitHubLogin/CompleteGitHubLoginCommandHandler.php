<?php

namespace App\CQRS\Domains\Auth\Commands\CompleteGitHubLogin;

use Throwable;
use App\Models\User;
use Illuminate\Support\Str;
use App\Support\BusinessRules;
use Illuminate\Support\Facades\Cache;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\AbstractProvider;
use App\Exceptions\Auth\AccountNotAllowedException;
use App\Exceptions\Auth\GitHubLoginFailedException;
use Laravel\Socialite\Contracts\User as SocialiteUser;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;
use App\CQRS\Domains\Groups\Commands\CreateDefaultGroups\CreateDefaultGroupsCommand;
use App\CQRS\Domains\Groups\Commands\CreateDefaultGroups\CreateDefaultGroupsCommandHandler;

/**
 * Scambia il codice OAuth con GitHub, verifica che l'account sia nell'allowlist,
 * crea o aggiorna l'utente e prepara un codice monouso per il frontend.
 *
 * Il token di accesso non passa mai nell'URL: il frontend riceve solo il codice
 * monouso (valido pochi secondi) e lo scambia con una POST.
 */
class CompleteGitHubLoginCommandHandler implements CommandHandlerInterface
{
    /**
     * Conclude il login con GitHub.
     *
     * @param CompleteGitHubLoginCommand $command Codice OAuth e state del callback.
     *
     * @return string Codice monouso da scambiare con il token di accesso.
     */
    public function handle(CompleteGitHubLoginCommand $command): string
    {
        $githubUser = $this->fetchGitHubUser($command->code);
        $login = (string) $githubUser->getNickname();

        if (! $this->isAllowed($login)) {
            throw new AccountNotAllowedException(trans('auth.account_not_allowed', ['login' => $login]));
        }

        // Il login GitHub può essere rilasciato e riassegnato: se quel nome appartiene già a un account
        // con un altro id, chi si presenta ora non è il proprietario.
        $githubId = (int) $githubUser->getId();
        $taken = User::query()->whereRaw('lower(github_login) = ?', [strtolower($login)])->where('github_id', '!=', $githubId)->exists();

        if ($taken && ! User::query()->where('github_id', $githubId)->exists()) {
            throw new AccountNotAllowedException(trans('auth.account_not_allowed', ['login' => $login]));
        }

        $user = User::updateOrCreate(
            ['github_id' => (int) $githubUser->getId()],
            [
                'github_login' => $login,
                'name' => $githubUser->getName() ?: $login,
                'email' => $githubUser->getEmail(),
                'avatar_url' => $githubUser->getAvatar(),
            ],
        );

        app(CreateDefaultGroupsCommandHandler::class)->handle(new CreateDefaultGroupsCommand);

        $loginCode = Str::random(BusinessRules::TOKEN_LENGTH);
        Cache::put("auth:login-code:{$loginCode}", $user->id, BusinessRules::LOGIN_CODE_TTL_SECONDS);

        return $loginCode;
    }

    /**
     * Scambia il codice OAuth con un token e legge il profilo GitHub.
     *
     * @param string $code Codice OAuth restituito da GitHub.
     *
     * @return SocialiteUser
     */
    private function fetchGitHubUser(string $code): SocialiteUser
    {
        try {
            /** @var AbstractProvider $driver */
            $driver = Socialite::driver('github');
            $driver->stateless();

            $response = $driver->getAccessTokenResponse($code);
            $token = $response['access_token'] ?? null;

            if (! is_string($token) || $token === '') {
                throw new GitHubLoginFailedException(trans('auth.github_login_failed'));
            }

            return $driver->userFromToken($token);
        } catch (GitHubLoginFailedException $e) {
            throw $e;
        } catch (Throwable $e) {
            throw new GitHubLoginFailedException(trans('auth.github_login_failed'), previous: $e);
        }
    }

    /**
     * Verifica se il login GitHub è nell'allowlist (confronto senza distinzione di maiuscole).
     *
     * @param string $login Login GitHub da verificare.
     *
     * @return bool
     */
    private function isAllowed(string $login): bool
    {
        $allowed = array_map('strtolower', (array) config('github.allowed_logins'));

        return $login !== '' && in_array(strtolower($login), $allowed, true);
    }
}
