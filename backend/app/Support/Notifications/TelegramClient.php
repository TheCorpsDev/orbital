<?php

namespace App\Support\Notifications;

use RuntimeException;
use Illuminate\Support\Sleep;
use App\Support\BusinessRules;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Client\ConnectionException;

/**
 * Client minimo della Bot API di Telegram.
 */
class TelegramClient
{
    /**
     * Il bot è configurato?
     *
     * @return bool
     */
    public function configured(): bool
    {
        return (string) config('orbital.telegram.bot_token') !== '';
    }

    /**
     * Invia un messaggio; con $silent arriva senza suono (ore di silenzio).
     *
     * @param string $chatId Chat di destinazione.
     * @param string $text Testo (HTML semplice).
     * @param bool $silent Senza suono.
     *
     * @return bool Inviato con successo.
     */
    public function send(string $chatId, string $text, bool $silent = false): bool
    {
        return $this->call('sendMessage', [
            'chat_id' => $chatId,
            'text' => $text,
            'parse_mode' => 'HTML',
            'disable_notification' => $silent,
            'disable_web_page_preview' => true,
        ]) !== null;
    }

    /**
     * Nome utente del bot (per il link t.me).
     *
     * @return string|null
     */
    public function username(): ?string
    {
        return $this->call('getMe')['username'] ?? null;
    }

    /**
     * Cerca tra i messaggi recenti al bot quello con il codice di collegamento.
     *
     * @param string $code Codice mostrato in Impostazioni.
     *
     * @return string|null Chat che ha inviato il codice.
     */
    public function findChatWithCode(string $code): ?string
    {
        foreach ((array) $this->call('getUpdates', ['limit' => 100]) as $update) {
            $message = $update['message'] ?? null;

            if (is_array($message) && str_contains((string) ($message['text'] ?? ''), $code)) {
                return (string) $message['chat']['id'];
            }
        }

        return null;
    }

    /**
     * Invia un messaggio con una tastiera di bottoni sotto.
     *
     * @param string $chatId Chat.
     * @param string $text Testo HTML.
     * @param list<list<array<string, string>>> $keyboard Righe di bottoni (text + callback_data o url).
     *
     * @return int|null Id del messaggio inviato.
     */
    public function sendWithKeyboard(string $chatId, string $text, array $keyboard): ?int
    {
        $result = $this->call('sendMessage', [
            'chat_id' => $chatId,
            'text' => $text,
            'parse_mode' => 'HTML',
            'disable_web_page_preview' => true,
            'reply_markup' => ['inline_keyboard' => $keyboard],
        ]);

        return isset($result['message_id']) ? (int) $result['message_id'] : null;
    }

    /**
     * Sostituisce testo e bottoni di un messaggio già inviato.
     *
     * @param string $chatId Chat.
     * @param int $messageId Messaggio.
     * @param string $text Nuovo testo HTML.
     * @param list<list<array<string, string>>> $keyboard Nuovi bottoni (vuoto per toglierli).
     *
     * @return void
     */
    public function edit(string $chatId, int $messageId, string $text, array $keyboard = []): void
    {
        $this->call('editMessageText', [
            'chat_id' => $chatId,
            'message_id' => $messageId,
            'text' => $text,
            'parse_mode' => 'HTML',
            'disable_web_page_preview' => true,
            'reply_markup' => ['inline_keyboard' => $keyboard],
        ]);
    }

    /**
     * Risponde al tocco di un bottone (toglie la rotellina; $text compare come avviso breve).
     *
     * @param string $callbackId Id del tocco.
     * @param string|null $text Avviso.
     *
     * @return void
     */
    public function answerCallback(string $callbackId, ?string $text = null): void
    {
        $this->call('answerCallbackQuery', array_filter(['callback_query_id' => $callbackId, 'text' => $text]));
    }

    /**
     * Mostra "sta scrivendo…" mentre il bot lavora.
     *
     * @param string $chatId Chat.
     *
     * @return void
     */
    public function typing(string $chatId): void
    {
        $this->call('sendChatAction', ['chat_id' => $chatId, 'action' => 'typing']);
    }

    /**
     * Scarica un file inviato al bot (vocali, audio), ripetendo getFile e il download
     * se Telegram risponde con un errore temporaneo.
     *
     * @param string $fileId Id del file.
     *
     * @return array{contents: string, name: string}|null
     */
    public function download(string $fileId): ?array
    {
        if (! $this->configured()) {
            return null;
        }

        for ($attempt = 1; $attempt <= BusinessRules::TELEGRAM_DOWNLOAD_ATTEMPTS; $attempt++) {
            $file = $this->downloadOnce($fileId, $attempt);

            if ($file !== null) {
                return $file;
            }

            if ($attempt < BusinessRules::TELEGRAM_DOWNLOAD_ATTEMPTS) {
                Sleep::for(BusinessRules::TELEGRAM_DOWNLOAD_RETRY_MS)->milliseconds();
            }
        }

        return null;
    }

    /**
     * Aggiornamenti in attesa (long polling, solo senza webhook).
     *
     * @param int $offset Primo aggiornamento non ancora letto.
     * @param int $timeout Secondi di attesa.
     *
     * @return list<array<string, mixed>>
     */
    public function updates(int $offset, int $timeout): array
    {
        return array_values((array) $this->call('getUpdates', ['offset' => $offset, 'timeout' => $timeout, 'allowed_updates' => ['message', 'callback_query']], $timeout + 5));
    }

    /**
     * Registra il webhook con il segreto, o lo toglie se $url è null.
     *
     * @param string|null $url Indirizzo pubblico del webhook.
     * @param string|null $secret Segreto inviato da Telegram in ogni richiesta.
     *
     * @return bool
     */
    public function setWebhook(?string $url, ?string $secret = null): bool
    {
        return $url === null
            ? $this->call('deleteWebhook') !== null
            : $this->call('setWebhook', ['url' => $url, 'secret_token' => $secret, 'allowed_updates' => ['message', 'callback_query']]) !== null;
    }

    /**
     * Chiamata alla Bot API; null in caso di errore.
     *
     * @param string $method Metodo dell'API.
     * @param array<string, mixed> $payload Parametri.
     * @param int $timeout Secondi di attesa della risposta.
     *
     * @return array<mixed>|null
     */
    private function call(string $method, array $payload = [], int $timeout = 10): ?array
    {
        if (! $this->configured()) {
            return null;
        }

        try {
            $url = config('orbital.telegram.api_url') . '/bot' . config('orbital.telegram.bot_token') . '/' . $method;
            $response = Http::timeout($timeout)->asJson()->post($url, $payload);
        } catch (ConnectionException $e) {
            report($this->withoutToken($e));

            return null;
        }

        if (! $response->successful() || ! $response->json('ok')) {
            return null;
        }

        // Alcuni metodi (editMessageText, answerCallbackQuery) restituiscono true invece di un oggetto.
        $result = $response->json('result');

        return is_array($result) ? $result : [];
    }

    /**
     * Un tentativo di download: chiede il percorso con getFile e poi scarica il file.
     * Se un passo fallisce registra nel log quale, con stato HTTP e descrizione di Telegram.
     *
     * @param string $fileId Id del file.
     * @param int $attempt Numero del tentativo (per il log).
     *
     * @return array{contents: string, name: string}|null
     */
    private function downloadOnce(string $fileId, int $attempt): ?array
    {
        $base = config('orbital.telegram.api_url');
        $token = config('orbital.telegram.bot_token');

        try {
            $response = Http::timeout(10)->asJson()->post($base . '/bot' . $token . '/getFile', ['file_id' => $fileId]);
        } catch (ConnectionException $e) {
            $this->logDownloadFailure('getFile', $attempt, null, $this->withoutToken($e)->getMessage());

            return null;
        }

        $path = $response->json('result.file_path');

        if (! $response->successful() || ! $response->json('ok') || ! is_string($path)) {
            $this->logDownloadFailure('getFile', $attempt, $response->status(), $this->describe($response));

            return null;
        }

        try {
            $response = Http::timeout(30)->get($base . '/file/bot' . $token . '/' . $path);
        } catch (ConnectionException $e) {
            $this->logDownloadFailure('file', $attempt, null, $this->withoutToken($e)->getMessage());

            return null;
        }

        if (! $response->successful()) {
            $this->logDownloadFailure('file', $attempt, $response->status(), $this->describe($response));

            return null;
        }

        // I vocali di Telegram sono «.oga» (Ogg Opus): Whisper accetta lo stesso audio solo con l'estensione «.ogg».
        return ['contents' => $response->body(), 'name' => (string) preg_replace('/\.oga$/i', '.ogg', basename($path))];
    }

    /**
     * Descrizione dell'errore restituita da Telegram, senza il token del bot.
     *
     * @param Response $response Risposta di Telegram.
     *
     * @return string|null
     */
    private function describe(Response $response): ?string
    {
        $description = $response->json('description');

        return is_string($description) ? $this->stripToken($description) : null;
    }

    /**
     * Registra nel log un download non riuscito.
     *
     * @param string $step Passo fallito: «getFile» o «file».
     * @param int $attempt Numero del tentativo.
     * @param int|null $status Stato HTTP (null se la connessione è fallita).
     * @param string|null $reason Descrizione dell'errore.
     *
     * @return void
     */
    private function logDownloadFailure(string $step, int $attempt, ?int $status, ?string $reason): void
    {
        Log::warning(trans('notifications.telegram_download_failed'), [
            'step' => $step,
            'attempt' => $attempt,
            'max_attempts' => BusinessRules::TELEGRAM_DOWNLOAD_ATTEMPTS,
            'status' => $status,
            'reason' => $reason,
        ]);
    }

    /**
     * Toglie il token del bot da un testo.
     *
     * @param string $text Testo.
     *
     * @return string
     */
    private function stripToken(string $text): string
    {
        $token = (string) config('orbital.telegram.bot_token');

        return $token === '' ? $text : str_replace($token, '***', $text);
    }

    /**
     * Copia dell'eccezione senza il token del bot: l'indirizzo con il token nel percorso finirebbe nel log.
     *
     * @param ConnectionException $e Errore di connessione.
     *
     * @return RuntimeException
     */
    private function withoutToken(ConnectionException $e): RuntimeException
    {
        return new RuntimeException($this->stripToken($e->getMessage()), previous: null);
    }
}
