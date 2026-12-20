<?php

namespace App\Support\Uptime;

use App\Enums\UptimeStatus;
use App\Data\Uptime\UptimeMetricData;

/**
 * Legge il testo Prometheus di /metrics di Uptime Kuma e ne ricava un elenco di monitor.
 *
 * Ogni monitor compare con le stesse etichette (monitor_name, monitor_type, monitor_url,
 * monitor_hostname, monitor_port e, dalla versione 2, monitor_id) in più metriche.
 */
final class UptimeKumaMetrics
{
    /** Stato del monitor: 0 giù, 1 su, 2 in attesa, 3 manutenzione. */
    private const string STATUS = 'monitor_status';

    /** Tempo di risposta in millisecondi. */
    private const string RESPONSE_TIME = 'monitor_response_time';

    /** Giorni alla scadenza del certificato TLS. */
    private const string CERT_DAYS = 'monitor_cert_days_remaining';

    /** Valore con cui Uptime Kuma scrive un'etichetta vuota. */
    private const string NULL_LABEL = 'null';

    /** Riga di una metrica: nome{etichette} valore [timestamp]. */
    private const string LINE = '/^([a-zA-Z_:][a-zA-Z0-9_:]*)\{(.*)\}\s+(\S+)(?:\s+\d+)?$/';

    /** Coppia etichetta="valore" con virgolette e barre rovesciate escapate. */
    private const string LABEL = '/([a-zA-Z_][a-zA-Z0-9_]*)="((?:[^"\\\\]|\\\\.)*)"/';

    /**
     * La risposta sembra davvero l'output Prometheus di Uptime Kuma?
     *
     * @param string $body Corpo della risposta.
     *
     * @return bool
     */
    public static function looksValid(string $body): bool
    {
        return str_contains($body, '# TYPE ') || str_contains($body, self::STATUS);
    }

    /**
     * Monitor presenti nel testo, nell'ordine in cui compaiono.
     *
     * @param string $body Corpo della risposta di /metrics.
     *
     * @return list<UptimeMetricData>
     */
    public static function parse(string $body): array
    {
        /** @var array<string, array{labels: array<string, string>, values: array<string, float|null>}> $monitors */
        $monitors = [];

        foreach (preg_split('/\R/', $body) ?: [] as $line) {
            $line = trim($line);

            if ($line === '' || str_starts_with($line, '#') || ! preg_match(self::LINE, $line, $match)) {
                continue;
            }

            [, $metric, $rawLabels, $rawValue] = $match;

            if (! in_array($metric, [self::STATUS, self::RESPONSE_TIME, self::CERT_DAYS], true)) {
                continue;
            }

            $labels = self::labels($rawLabels);

            if (($labels['monitor_name'] ?? '') === '') {
                continue;
            }

            $key = $labels['monitor_id'] ?? $labels['monitor_name'] . '|' . ($labels['monitor_type'] ?? '');
            $monitors[$key] ??= ['labels' => $labels, 'values' => []];
            $monitors[$key]['values'][$metric] = is_numeric($rawValue) ? (float) $rawValue : null;
        }

        $result = [];

        foreach ($monitors as $monitor) {
            $status = $monitor['values'][self::STATUS] ?? null;

            if ($status === null) {
                continue;
            }

            $labels = $monitor['labels'];
            $response = $monitor['values'][self::RESPONSE_TIME] ?? null;
            $cert = $monitor['values'][self::CERT_DAYS] ?? null;

            $result[] = new UptimeMetricData(
                name: $labels['monitor_name'],
                kumaId: self::int($labels['monitor_id'] ?? null),
                type: self::text($labels['monitor_type'] ?? null) ?? 'http',
                url: self::url($labels['monitor_url'] ?? null),
                hostname: self::text($labels['monitor_hostname'] ?? null),
                port: self::int($labels['monitor_port'] ?? null),
                status: UptimeStatus::fromMetric($status),
                responseMs: $response !== null && $response >= 0 ? (int) round($response) : null,
                certDays: $cert !== null && $cert >= 0 ? (int) floor($cert) : null,
            );
        }

        return $result;
    }

    /**
     * Etichette di una riga.
     *
     * @param string $raw Testo tra le graffe.
     *
     * @return array<string, string>
     */
    private static function labels(string $raw): array
    {
        preg_match_all(self::LABEL, $raw, $matches, PREG_SET_ORDER);

        $labels = [];

        foreach ($matches as [, $name, $value]) {
            $labels[$name] = stripcslashes($value);
        }

        return $labels;
    }

    /**
     * Testo di un'etichetta, null se vuota.
     *
     * @param string|null $value Valore.
     *
     * @return string|null
     */
    private static function text(?string $value): ?string
    {
        $value = $value !== null ? trim($value) : null;

        return $value === null || $value === '' || $value === self::NULL_LABEL ? null : $value;
    }

    /**
     * Intero di un'etichetta, null se vuota o non numerica.
     *
     * @param string|null $value Valore.
     *
     * @return int|null
     */
    private static function int(?string $value): ?int
    {
        $value = self::text($value);

        return $value !== null && ctype_digit($value) ? (int) $value : null;
    }

    /**
     * Indirizzo controllato: solo http(s), così il frontend lo apre senza rischi.
     *
     * @param string|null $value Valore.
     *
     * @return string|null
     */
    private static function url(?string $value): ?string
    {
        $value = self::text($value);

        // Uptime Kuma scrive «https://» senza host per i monitor che non sono HTTP (ping, porta…).
        return $value !== null && preg_match('#^https?://[^/\s]+#i', $value) ? $value : null;
    }
}
