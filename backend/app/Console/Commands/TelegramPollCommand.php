<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Console\Attributes\Signature;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Support\Notifications\TelegramClient;
use Illuminate\Console\Attributes\Description;
use App\CQRS\Domains\AI\Commands\ProcessTelegramUpdate\ProcessTelegramUpdateCommand;

/**
 * Legge i messaggi del bot senza webhook (in locale, dove Telegram non può raggiungere il server).
 */
#[Signature('orbital:telegram-poll {--once : Legge una volta sola invece di restare in ascolto}')]
#[Description('Ascolta il bot Telegram in long polling (alternativa al webhook, per lo sviluppo)')]
class TelegramPollCommand extends Command
{
    /** Chiave in cache dell'ultimo aggiornamento letto. */
    private const string OFFSET_KEY = 'telegram-poll-offset';

    /** Secondi di attesa di ogni richiesta di long polling. */
    private const int WAIT_SECONDS = 25;

    /**
     * Esegue il comando.
     *
     * @param TelegramClient $telegram Client del bot.
     *
     * @return int
     */
    public function handle(TelegramClient $telegram): int
    {
        if (! $telegram->configured()) {
            $this->error('TELEGRAM_BOT_TOKEN is missing.');

            return self::FAILURE;
        }

        $this->info('Listening to the bot (Ctrl+C to stop). With a webhook registered run orbital:telegram-webhook --remove first.');

        do {
            $offset = (int) Cache::get(self::OFFSET_KEY, 0);

            foreach ($telegram->updates($offset, $this->option('once') ? 0 : self::WAIT_SECONDS) as $update) {
                Cache::forever(self::OFFSET_KEY, (int) $update['update_id'] + 1);
                CommandBus::dispatch(new ProcessTelegramUpdateCommand(update: $update));
                $this->line('Update ' . $update['update_id'] . ' handled.');
            }
        } while (! $this->option('once'));

        return self::SUCCESS;
    }
}
