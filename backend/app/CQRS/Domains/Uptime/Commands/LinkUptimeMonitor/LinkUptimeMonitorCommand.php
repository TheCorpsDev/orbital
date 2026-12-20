<?php

namespace App\CQRS\Domains\Uptime\Commands\LinkUptimeMonitor;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che collega un monitor di Uptime Kuma a un progetto (o lo scollega).
 */
#[BroadcastsChanges(RealtimeTopic::Uptime)]
#[CommandHandler(LinkUptimeMonitorCommandHandler::class)]
#[CommandValidator(LinkUptimeMonitorCommandValidator::class)]
readonly class LinkUptimeMonitorCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $monitorId Monitor.
     * @param int|null $projectId Progetto; null = nessun progetto.
     */
    public function __construct(
        public int $monitorId,
        public ?int $projectId,
    ) {}
}
