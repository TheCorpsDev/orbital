<?php

namespace App\Support\Uptime;

use Illuminate\Support\Facades\Http;
use App\Data\Uptime\UptimeMetricData;
use Illuminate\Http\Client\ConnectionException;
use App\Exceptions\Uptime\UptimeKumaUnreachableException;
use App\Exceptions\Uptime\UptimeKumaUnauthorizedException;
use Symfony\Component\HttpFoundation\Response as HttpStatus;
use App\Exceptions\Uptime\UptimeKumaInvalidResponseException;

/**
 * Client di Uptime Kuma: legge lo stato dei monitor da /metrics con la chiave API (Basic Auth, utente vuoto).
 */
class UptimeKumaClient
{
    /** Percorso dell'endpoint Prometheus di Uptime Kuma. */
    private const string METRICS_PATH = '/metrics';

    /**
     * Monitor e stato attuale.
     *
     * @param string $url Indirizzo di Uptime Kuma (senza /metrics).
     * @param string $key Chiave API creata in Uptime Kuma › Impostazioni › Chiavi API.
     *
     * @return list<UptimeMetricData>
     *
     * @throws UptimeKumaUnreachableException Indirizzo non raggiungibile o errore del server.
     * @throws UptimeKumaUnauthorizedException Chiave rifiutata.
     * @throws UptimeKumaInvalidResponseException All'indirizzo non risponde Uptime Kuma.
     */
    public function metrics(string $url, #[\SensitiveParameter] string $key): array
    {
        try {
            $response = Http::withBasicAuth('', $key)
                ->accept('text/plain')
                ->timeout((int) config('orbital.uptime_kuma.timeout'))
                ->get(self::normalize($url) . self::METRICS_PATH);
        } catch (ConnectionException $e) {
            throw new UptimeKumaUnreachableException('Uptime Kuma is unreachable.', previous: $e);
        }

        if (in_array($response->status(), [HttpStatus::HTTP_UNAUTHORIZED, HttpStatus::HTTP_FORBIDDEN], true)) {
            throw new UptimeKumaUnauthorizedException('Uptime Kuma rejected the API key.');
        }

        if ($response->status() === HttpStatus::HTTP_NOT_FOUND || ($response->successful() && ! UptimeKumaMetrics::looksValid($response->body()))) {
            throw new UptimeKumaInvalidResponseException('No Uptime Kuma metrics at this address.');
        }

        if (! $response->successful()) {
            throw new UptimeKumaUnreachableException('Uptime Kuma error ' . $response->status() . '.');
        }

        return UptimeKumaMetrics::parse($response->body());
    }

    /**
     * Indirizzo senza barra finale e senza /metrics copiato per errore.
     *
     * @param string $url Indirizzo inserito.
     *
     * @return string
     */
    public static function normalize(string $url): string
    {
        $url = rtrim(trim($url), '/');

        return str_ends_with($url, self::METRICS_PATH) ? substr($url, 0, -strlen(self::METRICS_PATH)) : $url;
    }
}
