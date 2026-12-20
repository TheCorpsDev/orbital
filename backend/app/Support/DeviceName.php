<?php

namespace App\Support;

/**
 * Nome leggibile del dispositivo a partire dallo User-Agent (es. "Chrome su Mac", "iPhone").
 */
final class DeviceName
{
    /**
     * Ricava il nome.
     *
     * @param string|null $userAgent User-Agent della richiesta.
     *
     * @return string
     */
    public static function fromUserAgent(?string $userAgent): string
    {
        $ua = (string) $userAgent;

        $system = match (true) {
            str_contains($ua, 'iPhone') => 'iPhone',
            str_contains($ua, 'iPad') => 'iPad',
            str_contains($ua, 'Android') => 'Android',
            str_contains($ua, 'Mac OS') => 'Mac',
            str_contains($ua, 'Windows') => 'Windows',
            str_contains($ua, 'Linux') => 'Linux',
            default => null,
        };

        $browser = match (true) {
            str_contains($ua, 'Edg/') => 'Edge',
            str_contains($ua, 'Firefox/') => 'Firefox',
            str_contains($ua, 'Chrome/') => 'Chrome',
            str_contains($ua, 'Safari/') => 'Safari',
            default => null,
        };

        if ($system === 'iPhone' || $system === 'iPad' || $system === 'Android') {
            return $system;
        }

        return trim(implode(' · ', array_filter([$browser, $system]))) ?: 'Browser';
    }
}
