<?php

namespace App\CQRS\Domains\Uptime\Commands\SaveUptimeKuma;

use App\Models\UptimeKumaConnection;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Senza una chiave salvata, la chiave API è obbligatoria.
 */
class SaveUptimeKumaCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica che ci sia una chiave da usare.
     *
     * @param object $command Comando SaveUptimeKumaCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var SaveUptimeKumaCommand $command */
        if ($command->apiKey === null && ! UptimeKumaConnection::current()->isConfigured()) {
            throw ValidationException::withMessages(['api_key' => trans('uptime.key_required')]);
        }
    }
}
