<?php

namespace App\CQRS\Domains\Auth\Commands\CompleteOnboarding;

use App\Models\User;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Registra la data di fine del primo avvio, se non già impostata.
 */
class CompleteOnboardingCommandHandler implements CommandHandlerInterface
{
    /**
     * Segna il primo avvio come concluso.
     *
     * @param CompleteOnboardingCommand $command Utente che conclude il primo avvio.
     *
     * @return User
     */
    public function handle(CompleteOnboardingCommand $command): User
    {
        $user = User::findOrFail($command->userId);

        if (! $user->isOnboarded()) {
            $user->update(['onboarded_at' => now()]);
        }

        return $user;
    }
}
