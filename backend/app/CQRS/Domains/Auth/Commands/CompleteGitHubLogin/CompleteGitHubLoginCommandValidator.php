<?php

namespace App\CQRS\Domains\Auth\Commands\CompleteGitHubLogin;

use Illuminate\Support\Facades\Cache;
use App\Exceptions\Auth\GitHubLoginFailedException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Verifica che lo state del callback sia stato emesso da Orbital e non sia già stato usato.
 */
class CompleteGitHubLoginCommandValidator implements ValidatesCommandInterface
{
    /**
     * Consuma lo state dalla cache: se manca, il callback è scaduto o contraffatto.
     *
     * @param object $command Comando CompleteGitHubLoginCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var CompleteGitHubLoginCommand $command */
        if (Cache::pull("auth:github-state:{$command->state}") !== true) {
            throw new GitHubLoginFailedException(trans('auth.github_state_invalid'));
        }
    }
}
