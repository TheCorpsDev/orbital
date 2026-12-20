<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Console\Attributes\Signature;
use App\Support\Notifications\TelegramClient;
use Illuminate\Console\Attributes\Description;

/**
 * Registra (o toglie) il webhook del bot Telegram verso APP_URL, con il segreto TELEGRAM_WEBHOOK_SECRET.
 */
#[Signature('orbital:telegram-webhook {--remove : Toglie il webhook (per usare orbital:telegram-poll)}')]
#[Description('Registra il webhook del bot Telegram per l\'assistente vocale')]
class TelegramWebhookCommand extends Command
{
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

        if ($this->option('remove')) {
            $telegram->setWebhook(null);
            $this->info('Webhook removed.');

            return self::SUCCESS;
        }

        $secret = (string) config('orbital.telegram.webhook_secret');
        if ($secret === '') {
            $this->error('Set TELEGRAM_WEBHOOK_SECRET in .env first, for example: ' . bin2hex(random_bytes(24)));

            return self::FAILURE;
        }

        $url = rtrim((string) config('app.url'), '/') . '/api/v1/telegram/webhook';
        if (! $telegram->setWebhook($url, $secret)) {
            $this->error('Telegram rejected the webhook (it must be a public https address): ' . $url);

            return self::FAILURE;
        }

        $this->info('Webhook registered: ' . $url);

        return self::SUCCESS;
    }
}
