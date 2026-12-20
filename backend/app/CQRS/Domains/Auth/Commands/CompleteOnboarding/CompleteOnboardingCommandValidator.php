<?php

namespace App\CQRS\Domains\Auth\Commands\CompleteOnboarding;

use App\Models\Repository;
use App\Models\GitHubInstallation;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il primo avvio si chiude solo con la GitHub App collegata e almeno un repository seguito.
 */
class CompleteOnboardingCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica i prerequisiti del primo avvio.
     *
     * @param object $command Comando CompleteOnboardingCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        if (! GitHubInstallation::query()->exists()) {
            throw ValidationException::withMessages(['installation' => trans('auth.onboarding_requires_installation')]);
        }

        if (! Repository::followed()->exists()) {
            throw ValidationException::withMessages(['repositories' => trans('auth.onboarding_requires_repository')]);
        }
    }
}
