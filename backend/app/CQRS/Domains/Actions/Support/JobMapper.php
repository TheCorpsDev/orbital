<?php

namespace App\CQRS\Domains\Actions\Support;

use Carbon\CarbonImmutable;

/**
 * Converte job e step dell'API Actions nel formato mostrato da Dettaglio esecuzione.
 */
final class JobMapper
{
    /**
     * Job con i suoi step.
     *
     * @param array<string, mixed> $job Job di GitHub.
     *
     * @return array<string, mixed>
     */
    public static function job(array $job): array
    {
        return [
            'id' => (int) $job['id'],
            'name' => (string) $job['name'],
            'status' => (string) $job['status'],
            'conclusion' => $job['conclusion'] ?? null,
            'outcome' => self::outcome((string) $job['status'], $job['conclusion'] ?? null),
            'duration_seconds' => self::duration($job['started_at'] ?? null, $job['completed_at'] ?? null),
            'html_url' => $job['html_url'] ?? null,
            'steps' => array_map(fn (array $step) => [
                'number' => (int) $step['number'],
                'name' => (string) $step['name'],
                'outcome' => self::outcome((string) $step['status'], $step['conclusion'] ?? null),
                'duration_seconds' => self::duration($step['started_at'] ?? null, $step['completed_at'] ?? null),
            ], $job['steps'] ?? []),
        ];
    }

    /**
     * Esito sintetico (ok, fail, run, skip).
     *
     * @param string $status Stato di GitHub.
     * @param string|null $conclusion Conclusione di GitHub.
     *
     * @return string
     */
    public static function outcome(string $status, ?string $conclusion): string
    {
        if ($status !== 'completed') {
            return 'run';
        }

        return match ($conclusion) {
            'success' => 'ok',
            'failure', 'timed_out', 'startup_failure', 'cancelled' => 'fail',
            default => 'skip',
        };
    }

    /**
     * Durata in secondi tra due date ISO, null se manca una delle due.
     *
     * @param string|null $start Inizio.
     * @param string|null $end Fine.
     *
     * @return int|null
     */
    public static function duration(?string $start, ?string $end): ?int
    {
        return $start && $end ? max(0, (int) CarbonImmutable::parse($start)->diffInSeconds(CarbonImmutable::parse($end))) : null;
    }
}
