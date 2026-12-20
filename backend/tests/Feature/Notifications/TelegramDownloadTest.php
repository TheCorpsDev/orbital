<?php

use Illuminate\Support\Sleep;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use App\Support\Notifications\TelegramClient;
use Illuminate\Http\Client\ConnectionException;

const DL_TOKEN = '123456:SEGRETO-di-prova';
const DL_BOT = 'api.telegram.org/bot' . DL_TOKEN;
const DL_FILE = 'api.telegram.org/file/bot' . DL_TOKEN . '/voice/file_1.oga';

beforeEach(function () {
    config(['orbital.telegram.bot_token' => DL_TOKEN, 'orbital.telegram.api_url' => 'https://api.telegram.org']);
    Sleep::fake();
    Log::spy();
});

it('riprova il download dopo un errore temporaneo di Telegram', function () {
    Http::fake([
        DL_BOT . '/getFile' => Http::sequence()
            ->push(['ok' => false, 'error_code' => 502, 'description' => 'Bad Gateway'], 502)
            ->push(['ok' => true, 'result' => ['file_path' => 'voice/file_1.oga']]),
        DL_FILE => Http::response('audio-ogg'),
    ]);

    $file = app(TelegramClient::class)->download('abc');

    expect($file)->toBe(['contents' => 'audio-ogg', 'name' => 'file_1.ogg']);
    Sleep::assertSleptTimes(1);
    Log::shouldHaveReceived('warning')->once()->withArgs(fn (string $message, array $context) => $context['step'] === 'getFile' && $context['status'] === 502 && $context['reason'] === 'Bad Gateway' && $context['attempt'] === 1);
});

it('riprova anche quando fallisce il download del file', function () {
    Http::fake([
        DL_BOT . '/getFile' => Http::response(['ok' => true, 'result' => ['file_path' => 'voice/file_1.oga']]),
        DL_FILE => Http::sequence()->push('', 500)->push('audio-ogg'),
    ]);

    expect(app(TelegramClient::class)->download('abc'))->toBe(['contents' => 'audio-ogg', 'name' => 'file_1.ogg']);
    Log::shouldHaveReceived('warning')->once()->withArgs(fn (string $message, array $context) => $context['step'] === 'file' && $context['status'] === 500);
});

it('si arrende dopo tre tentativi se l\'errore persiste', function () {
    Http::fake([DL_BOT . '/getFile' => Http::response(['ok' => false, 'error_code' => 400, 'description' => 'Bad Request: file is too big'], 400)]);

    expect(app(TelegramClient::class)->download('abc'))->toBeNull();
    Http::assertSentCount(3);
    Sleep::assertSleptTimes(2);
    Log::shouldHaveReceived('warning')->times(3);
});

it('non scrive il token del bot nel log del download', function () {
    Http::fake(fn () => throw new ConnectionException('cURL error 28 for https://' . DL_BOT . '/getFile'));

    expect(app(TelegramClient::class)->download('abc'))->toBeNull();
    Log::shouldHaveReceived('warning')->times(3)->withArgs(fn (string $message, array $context) => $context['status'] === null && str_contains((string) $context['reason'], 'api.telegram.org') && ! str_contains(json_encode($context), 'SEGRETO-di-prova'));
});

it('senza bot configurato non chiama Telegram', function () {
    config(['orbital.telegram.bot_token' => '']);
    Http::fake();

    expect(app(TelegramClient::class)->download('abc'))->toBeNull();
    Http::assertNothingSent();
});
