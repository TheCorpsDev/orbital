<?php

namespace App\CQRS\Domains\Uptime\Commands\SaveUptimeKuma;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\Sensitive;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che collega Uptime Kuma (o ne cambia indirizzo, chiave e intervallo) e legge subito i monitor.
 *
 * Senza transazione (#[WithoutTransaction]): verifica l'indirizzo con una chiamata HTTP prima di salvare.
 */
#[WithoutTransaction]
#[BroadcastsChanges(RealtimeTopic::Uptime)]
#[CommandHandler(SaveUptimeKumaCommandHandler::class)]
#[CommandValidator(SaveUptimeKumaCommandValidator::class)]
readonly class SaveUptimeKumaCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $url Indirizzo di Uptime Kuma.
     * @param string|null $apiKey Nuova chiave API (censurata nel log); null = tiene quella salvata.
     * @param int $intervalMinutes Ogni quanti minuti leggere lo stato.
     */
    public function __construct(
        public string $url,
        #[Sensitive] public ?string $apiKey,
        public int $intervalMinutes,
    ) {}
}
