<?php

use App\Enums\UptimeStatus;
use App\Support\Uptime\UptimeKumaClient;
use App\Support\Uptime\UptimeKumaMetrics;

it('legge i monitor della versione 1, con le etichette vuote scritte come null', function () {
    $body = <<<'TXT'
        # HELP monitor_cert_days_remaining The number of days remaining until the certificate expires
        # TYPE monitor_cert_days_remaining gauge
        monitor_cert_days_remaining{monitor_name="Orbital",monitor_type="http",monitor_url="https://orbital.example.com",monitor_hostname="null",monitor_port="null"} 64
        monitor_cert_days_remaining{monitor_name="VPS",monitor_type="ping",monitor_url="https://",monitor_hostname="203.0.113.10",monitor_port="null"} -1
        # HELP monitor_response_time Monitor Response Time (ms)
        # TYPE monitor_response_time gauge
        monitor_response_time{monitor_name="Orbital",monitor_type="http",monitor_url="https://orbital.example.com",monitor_hostname="null",monitor_port="null"} 182
        monitor_response_time{monitor_name="VPS",monitor_type="ping",monitor_url="https://",monitor_hostname="203.0.113.10",monitor_port="null"} 12.4
        # HELP monitor_status Monitor Status (1 = UP, 0= DOWN, 2= PENDING, 3= MAINTENANCE)
        # TYPE monitor_status gauge
        monitor_status{monitor_name="Orbital",monitor_type="http",monitor_url="https://orbital.example.com",monitor_hostname="null",monitor_port="null"} 1
        monitor_status{monitor_name="VPS",monitor_type="ping",monitor_url="https://",monitor_hostname="203.0.113.10",monitor_port="null"} 0
        process_cpu_user_seconds_total 0.5
        TXT;

    $monitors = UptimeKumaMetrics::parse($body);

    expect($monitors)->toHaveCount(2)
        ->and($monitors[0]->name)->toBe('Orbital')
        ->and($monitors[0]->kumaId)->toBeNull()
        ->and($monitors[0]->url)->toBe('https://orbital.example.com')
        ->and($monitors[0]->hostname)->toBeNull()
        ->and($monitors[0]->status)->toBe(UptimeStatus::Up)
        ->and($monitors[0]->responseMs)->toBe(182)
        ->and($monitors[0]->certDays)->toBe(64)
        ->and($monitors[1]->url)->toBeNull()
        ->and($monitors[1]->hostname)->toBe('203.0.113.10')
        ->and($monitors[1]->status)->toBe(UptimeStatus::Down)
        ->and($monitors[1]->responseMs)->toBe(12)
        ->and($monitors[1]->certDays)->toBeNull();
});

it('usa monitor_id della versione 2 e distingue monitor con lo stesso nome', function () {
    $body = implode("\n", [
        'monitor_status{monitor_id="7",monitor_name="API",monitor_type="http",monitor_url="https://a.example.com",monitor_hostname="null",monitor_port="null"} 2',
        'monitor_status{monitor_id="8",monitor_name="API",monitor_type="port",monitor_url="null",monitor_hostname="db",monitor_port="3306"} 3',
    ]);

    $monitors = UptimeKumaMetrics::parse($body);

    expect($monitors)->toHaveCount(2)
        ->and($monitors[0]->kumaId)->toBe(7)
        ->and($monitors[0]->status)->toBe(UptimeStatus::Pending)
        ->and($monitors[1]->kumaId)->toBe(8)
        ->and($monitors[1]->port)->toBe(3306)
        ->and($monitors[1]->status)->toBe(UptimeStatus::Maintenance);
});

it('gestisce virgolette escapate, valori non numerici e indirizzi non http', function () {
    $body = implode("\n", [
        'monitor_status{monitor_name="Sito \"nuovo\"",monitor_type="keyword",monitor_url="javascript:alert(1)",monitor_hostname="null",monitor_port="null"} 1',
        'monitor_response_time{monitor_name="Sito \"nuovo\"",monitor_type="keyword",monitor_url="javascript:alert(1)",monitor_hostname="null",monitor_port="null"} NaN',
        'monitor_response_time{monitor_name="Senza stato",monitor_type="http",monitor_url="null",monitor_hostname="null",monitor_port="null"} 10',
    ]);

    $monitors = UptimeKumaMetrics::parse($body);

    expect($monitors)->toHaveCount(1)
        ->and($monitors[0]->name)->toBe('Sito "nuovo"')
        ->and($monitors[0]->url)->toBeNull()
        ->and($monitors[0]->responseMs)->toBeNull();
});

it('riconosce una risposta che non viene da Uptime Kuma', function () {
    expect(UptimeKumaMetrics::looksValid('<!doctype html><title>Login</title>'))->toBeFalse()
        ->and(UptimeKumaMetrics::looksValid("# TYPE process_cpu_user_seconds_total counter\n"))->toBeTrue();
});

it('normalizza l\'indirizzo togliendo barra finale e /metrics', function () {
    expect(UptimeKumaClient::normalize(' https://uptime.example.com/metrics '))->toBe('https://uptime.example.com')
        ->and(UptimeKumaClient::normalize('https://uptime.example.com/'))->toBe('https://uptime.example.com');
});
