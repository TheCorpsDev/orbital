<?php

namespace App\Console\Commands;

use Minishlink\WebPush\VAPID;
use Illuminate\Console\Command;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Attributes\Description;

/**
 * Genera la coppia di chiavi VAPID per le notifiche push.
 */
#[Signature('orbital:vapid')]
#[Description('Genera le chiavi VAPID da copiare nel file .env')]
class GenerateVapidKeysCommand extends Command
{
    /**
     * Esegue il comando.
     *
     * @return int
     */
    public function handle(): int
    {
        $keys = VAPID::createVapidKeys();
        $this->line('VAPID_PUBLIC_KEY=' . $keys['publicKey']);
        $this->line('VAPID_PRIVATE_KEY=' . $keys['privateKey']);

        return self::SUCCESS;
    }
}
