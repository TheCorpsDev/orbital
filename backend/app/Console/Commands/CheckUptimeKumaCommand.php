<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Console\Attributes\Signature;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use Illuminate\Console\Attributes\Description;
use App\CQRS\Domains\Uptime\Commands\CheckUptimeKuma\CheckUptimeKumaCommand as CheckUptimeKuma;

/**
 * Legge lo stato dei monitor di Uptime Kuma quando è passato l'intervallo scelto nelle impostazioni.
 */
#[Signature('orbital:uptime {--force : Legge subito, anche se l\'intervallo non è passato}')]
#[Description('Legge lo stato dei monitor di Uptime Kuma')]
class CheckUptimeKumaCommand extends Command
{
    /**
     * Esegue il comando.
     *
     * @return int
     */
    public function handle(): int
    {
        CommandBus::dispatch(new CheckUptimeKuma(force: (bool) $this->option('force')));

        return self::SUCCESS;
    }
}
