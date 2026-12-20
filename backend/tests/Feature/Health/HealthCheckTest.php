<?php

use Illuminate\Support\Facades\Redis;

it('risponde 200 quando database e redis sono operativi', function (): void {
    Redis::shouldReceive('ping')->andReturn(true);

    $this->getJson('/healthz')
        ->assertOk()
        ->assertJson([
            'success' => true,
            'data' => ['database' => 'ok', 'redis' => 'ok'],
        ]);
});

it('risponde 503 quando redis non è raggiungibile', function (): void {
    Redis::shouldReceive('ping')->andThrow(new RuntimeException('down'));

    $this->getJson('/healthz')
        ->assertStatus(503)
        ->assertJson([
            'success' => false,
            'data' => ['database' => 'ok', 'redis' => 'error'],
        ]);
});

it('espone lo stato dei servizi anche sotto /api/v1', function (): void {
    Redis::shouldReceive('ping')->andReturn(true);

    $this->getJson('/api/v1/health')
        ->assertOk()
        ->assertJson(['success' => true]);
});

it('espone la liveness senza dipendenze', function (): void {
    $this->getJson('/up/live')
        ->assertOk()
        ->assertJson(['success' => true]);
});

it('restituisce 404 in json sulle rotte api inesistenti', function (): void {
    $this->getJson('/api/v1/non-esiste')
        ->assertNotFound()
        ->assertJson(['success' => false]);
});
