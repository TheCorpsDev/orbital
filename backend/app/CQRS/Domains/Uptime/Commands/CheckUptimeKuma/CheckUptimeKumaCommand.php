<?php

namespace App\CQRS\Domains\Uptime\Commands\CheckUptimeKuma;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che legge /metrics di Uptime Kuma, aggiorna i monitor, registra i controlli e avvisa se un servizio va giù.
 *
 * Schedulato ogni minuto (#[DoNotLog]); senza transazione (#[WithoutTransaction]) attorno alla chiamata HTTP:
 * legge prima da Uptime Kuma e apre una transazione breve solo attorno alle scritture.
 */
#[DoNotLog]
#[WithoutTransaction]
#[CommandHandler(CheckUptimeKumaCommandHandler::class)]
readonly class CheckUptimeKumaCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param bool $force Legge subito, anche se l'intervallo scelto non è ancora passato («Prova ora»).
     */
    public function __construct(
        public bool $force = false,
    ) {}
}
