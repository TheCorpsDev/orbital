<?php

namespace App\CQRS\Domains\Auth\Commands\LoginWithPassword;

use App\CQRS\Contracts\Attributes\Sensitive;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando di accesso con email e password, alternativa al login GitHub.
 */
#[CommandHandler(LoginWithPasswordCommandHandler::class)]
#[CommandValidator(LoginWithPasswordCommandValidator::class)]
readonly class LoginWithPasswordCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $email Email dell'account.
     * @param string $password Password in chiaro.
     * @param string|null $device Nome del dispositivo per le Sessioni attive.
     */
    public function __construct(
        public string $email,
        #[Sensitive] public string $password,
        public ?string $device = null,
    ) {}
}
