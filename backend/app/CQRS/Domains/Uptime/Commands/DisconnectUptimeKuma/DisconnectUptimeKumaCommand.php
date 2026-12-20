<?php

namespace App\CQRS\Domains\Uptime\Commands\DisconnectUptimeKuma;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che scollega Uptime Kuma: toglie la chiave e smette di leggere lo stato.
 */
#[BroadcastsChanges(RealtimeTopic::Uptime)]
#[CommandHandler(DisconnectUptimeKumaCommandHandler::class)]
readonly class DisconnectUptimeKumaCommand implements CommandInterface {}
