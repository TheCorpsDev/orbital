<?php

namespace App\Support\AI;

use JsonException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Client\PendingRequest;
use App\Exceptions\AI\InvalidGroqKeyException;
use App\Exceptions\AI\GroqRateLimitedException;
use App\Exceptions\AI\GroqUnavailableException;
use Illuminate\Http\Client\ConnectionException;
use Symfony\Component\HttpFoundation\Response as HttpStatus;

/**
 * Client dell'API di Groq (compatibile OpenAI). La chiave è quella dell'utente e viene passata a ogni chiamata.
 */
class GroqClient
{
    /**
     * Prova la chiave leggendo l'elenco dei modelli.
     *
     * @param string $key Chiave dell'utente.
     *
     * @return void
     *
     * @throws InvalidGroqKeyException Chiave rifiutata.
     * @throws GroqRateLimitedException Limite raggiunto.
     * @throws GroqUnavailableException Groq non raggiungibile.
     */
    public function verify(#[\SensitiveParameter] string $key): void
    {
        $this->send(fn () => $this->http($key)->get('/models'));
    }

    /**
     * Trascrive un audio con Whisper.
     *
     * @param string $key Chiave dell'utente.
     * @param string $contents Contenuto del file audio.
     * @param string $filename Nome del file (l'estensione indica il formato).
     * @param string $language Lingua (ISO 639-1).
     * @param string|null $prompt Parole attese (nomi dei progetti): Whisper le scrive come sono invece di tradurle.
     *
     * @return string Testo trascritto.
     */
    public function transcribe(#[\SensitiveParameter] string $key, string $contents, string $filename, string $language, ?string $prompt = null): string
    {
        $response = $this->send(fn () => $this->http($key)
            ->attach('file', $contents, $filename)
            ->post('/audio/transcriptions', [
                'model' => (string) config('orbital.groq.transcription_model'),
                'language' => $language,
                'response_format' => 'json',
                'temperature' => 0,
                ...($prompt !== null && $prompt !== '' ? ['prompt' => $prompt] : []),
            ]));

        return trim((string) $response->json('text'));
    }

    /**
     * Chiede al modello una risposta in JSON.
     *
     * @param string $key Chiave dell'utente.
     * @param string $system Istruzioni di sistema.
     * @param string $user Messaggio dell'utente.
     *
     * @return array<string, mixed>
     */
    public function json(#[\SensitiveParameter] string $key, string $system, string $user): array
    {
        $response = $this->send(fn () => $this->http($key)->asJson()->post('/chat/completions', [
            'model' => (string) config('orbital.groq.chat_model'),
            'temperature' => 0.2,
            'response_format' => ['type' => 'json_object'],
            'messages' => [
                ['role' => 'system', 'content' => $system],
                ['role' => 'user', 'content' => $user],
            ],
        ]));

        try {
            $decoded = json_decode((string) $response->json('choices.0.message.content'), true, 32, JSON_THROW_ON_ERROR);
        } catch (JsonException $e) {
            throw new GroqUnavailableException('Groq returned invalid JSON.', previous: $e);
        }

        return is_array($decoded) ? $decoded : [];
    }

    /**
     * Richiesta con la chiave dell'utente.
     *
     * @param string $key Chiave.
     *
     * @return PendingRequest
     */
    private function http(#[\SensitiveParameter] string $key): PendingRequest
    {
        return Http::baseUrl((string) config('orbital.groq.api_url'))
            ->withToken($key)
            ->acceptJson()
            ->timeout((int) config('orbital.groq.timeout'));
    }

    /**
     * Esegue la chiamata e traduce gli errori.
     *
     * @param callable(): Response $call Chiamata.
     *
     * @return Response
     */
    private function send(callable $call): Response
    {
        try {
            $response = $call();
        } catch (ConnectionException $e) {
            throw new GroqUnavailableException('Groq is unreachable.', previous: $e);
        }

        return match (true) {
            $response->successful() => $response,
            $response->status() === HttpStatus::HTTP_UNAUTHORIZED => throw new InvalidGroqKeyException('Groq rejected the key.'),
            $response->status() === HttpStatus::HTTP_TOO_MANY_REQUESTS => throw new GroqRateLimitedException('Groq rate limit reached.'),
            default => throw new GroqUnavailableException('Groq error ' . $response->status() . '.'),
        };
    }
}
