<?php

namespace App\CQRS\Domains\AI\Commands\ProcessTelegramUpdate;

use App\Support\AI\TelegramAssistant;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Passa l'aggiornamento all'assistente del bot.
 */
class ProcessTelegramUpdateCommandHandler implements CommandHandlerInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param TelegramAssistant $assistant Assistente del bot.
     */
    public function __construct(
        private TelegramAssistant $assistant,
    ) {}

    /**
     * Esegue il comando.
     *
     * @param ProcessTelegramUpdateCommand $command Aggiornamento.
     *
     * @return void
     */
    public function handle(ProcessTelegramUpdateCommand $command): void
    {
        $this->assistant->handle($command->update);
    }
}
