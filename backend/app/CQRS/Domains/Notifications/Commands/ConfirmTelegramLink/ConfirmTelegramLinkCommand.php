<?php

namespace App\CQRS\Domains\Notifications\Commands\ConfirmTelegramLink;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che cerca il codice tra i messaggi al bot e collega quella chat.
 */
#[CommandHandler(ConfirmTelegramLinkCommandHandler::class)]
readonly class ConfirmTelegramLinkCommand implements CommandInterface {}
