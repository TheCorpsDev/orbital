<?php

namespace App\CQRS\Domains\Uptime\Commands\SaveUptimeKuma;

use App\Support\BusinessRules;
use App\Models\UptimeKumaConnection;
use App\Support\Uptime\UptimeKumaClient;
use Illuminate\Validation\ValidationException;
use App\Exceptions\Uptime\UptimeKumaUnreachableException;
use App\Exceptions\Uptime\UptimeKumaUnauthorizedException;
use App\Exceptions\Uptime\UptimeKumaInvalidResponseException;
use App\CQRS\Domains\Uptime\Commands\CheckUptimeKuma\CheckUptimeKumaCommand;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;
use App\CQRS\Domains\Uptime\Commands\CheckUptimeKuma\CheckUptimeKumaCommandHandler;

/**
 * Prova indirizzo e chiave su /metrics e li salva solo se Uptime Kuma risponde; poi legge i monitor.
 * Se cambia solo l'intervallo (stesso indirizzo, nessuna chiave nuova) salva senza chiamare Uptime Kuma.
 */
class SaveUptimeKumaCommandHandler implements CommandHandlerInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param UptimeKumaClient $client Client di Uptime Kuma.
     * @param CheckUptimeKumaCommandHandler $check Lettura dei monitor.
     */
    public function __construct(
        private UptimeKumaClient $client,
        private CheckUptimeKumaCommandHandler $check,
    ) {}

    /**
     * Esegue il comando.
     *
     * @param SaveUptimeKumaCommand $command Indirizzo, chiave e intervallo.
     *
     * @return UptimeKumaConnection
     */
    public function handle(SaveUptimeKumaCommand $command): UptimeKumaConnection
    {
        $connection = UptimeKumaConnection::current();
        $url = UptimeKumaClient::normalize($command->url);

        if ($command->apiKey === null && $connection->isConfigured() && $connection->url === $url) {
            $connection->update(['interval_minutes' => $command->intervalMinutes]);

            return $connection;
        }

        $key = $command->apiKey ?? (string) $connection->api_key;

        try {
            $this->client->metrics($url, $key);
        } catch (UptimeKumaUnauthorizedException) {
            throw ValidationException::withMessages(['api_key' => trans('uptime.key_invalid')]);
        } catch (UptimeKumaInvalidResponseException) {
            throw ValidationException::withMessages(['url' => trans('uptime.not_kuma')]);
        } catch (UptimeKumaUnreachableException) {
            throw ValidationException::withMessages(['url' => trans('uptime.unreachable')]);
        }

        $connection->update([
            'url' => $url,
            'api_key' => $key,
            'key_last4' => substr($key, -BusinessRules::UPTIME_KEY_VISIBLE_DIGITS),
            'interval_minutes' => $command->intervalMinutes,
            'error' => null,
            'error_at' => null,
        ]);

        return $this->check->handle(new CheckUptimeKumaCommand(force: true));
    }
}
