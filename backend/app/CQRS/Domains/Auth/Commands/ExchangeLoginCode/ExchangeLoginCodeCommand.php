<?php

namespace App\CQRS\Domains\Auth\Commands\ExchangeLoginCode;

use App\CQRS\Contracts\Attributes\Sensitive;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che scambia il codice monouso del login GitHub con un token di accesso.
 */
#[CommandHandler(ExchangeLoginCodeCommandHandler::class)]
readonly class ExchangeLoginCodeCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $code Codice monouso ricevuto dal frontend nell'URL di ritorno.
     * @param string|null $device Nome del dispositivo per le Sessioni attive.
     */
    public function __construct(
        #[Sensitive] public string $code,
        public ?string $device = null,
    ) {}
}
