<?php

namespace App\CQRS\Domains\Notifications\Commands\DisconnectTelegram;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che scollega la chat Telegram.
 */
#[CommandHandler(DisconnectTelegramCommandHandler::class)]
readonly class DisconnectTelegramCommand implements CommandInterface {}
