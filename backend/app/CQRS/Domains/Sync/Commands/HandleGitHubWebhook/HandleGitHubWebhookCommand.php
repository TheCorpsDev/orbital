<?php

namespace App\CQRS\Domains\Sync\Commands\HandleGitHubWebhook;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che applica un evento webhook di GitHub. Non registrato nel log: i payload
 * sono grandi e arrivano a raffica.
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: upsert idempotenti di una riga; la risincronizzazione dell'installazione apre la propria transazione.
 */
#[DoNotLog]
#[WithoutTransaction]
#[CommandHandler(HandleGitHubWebhookCommandHandler::class)]
readonly class HandleGitHubWebhookCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $event Nome dell'evento (X-GitHub-Event).
     * @param array<string, mixed> $payload Corpo dell'evento.
     */
    public function __construct(
        public string $event,
        public array $payload,
    ) {}
}
