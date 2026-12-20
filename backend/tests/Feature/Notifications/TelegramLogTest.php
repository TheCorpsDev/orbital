<?php

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Exceptions;
use App\Support\Notifications\TelegramClient;
use Illuminate\Http\Client\ConnectionException;

it('non scrive il token del bot nel log quando la connessione a Telegram fallisce', function () {
    config(['orbital.telegram.bot_token' => '123456:SEGRETO-di-prova', 'orbital.telegram.api_url' => 'https://api.telegram.org']);
    Exceptions::fake();
    Http::fake(fn () => throw new ConnectionException('cURL error 28 for https://api.telegram.org/bot123456:SEGRETO-di-prova/getMe'));

    app(TelegramClient::class)->username();

    Exceptions::assertReported(fn (RuntimeException $e) => str_contains($e->getMessage(), 'api.telegram.org') && ! str_contains($e->getMessage(), 'SEGRETO-di-prova'));
});
