<?php

namespace App\Traits;

use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

/**
 * Fornisce metodi helper per costruire risposte JSON standardizzate nelle API.
 */
trait ApiResponse
{
    /**
     * Risposta di successo con dati opzionali.
     *
     * @param mixed  $data    Dati da includere nel campo "data" della risposta.
     * @param string $message Messaggio descrittivo dell'operazione completata.
     * @param int    $status  Codice HTTP della risposta (default 200).
     *
     * @return JsonResponse
     */
    protected function success(mixed $data = null, string $message = '', int $status = Response::HTTP_OK): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
        ], $status);
    }

    /**
     * Risposta 201 Created con i dati della risorsa appena creata.
     *
     * @param mixed  $data    Dati della risorsa creata.
     * @param string $message Messaggio descrittivo (default: messaggio generico di creazione).
     *
     * @return JsonResponse
     */
    protected function created(mixed $data = null, string $message = ''): JsonResponse
    {
        return $this->success($data, $message ?: trans('common.created'), Response::HTTP_CREATED);
    }

    /**
     * Risposta di errore con messaggio e codice HTTP.
     *
     * @param string     $message Messaggio di errore leggibile.
     * @param int        $status  Codice HTTP dell'errore (default 400).
     * @param mixed|null $errors  Dettagli aggiuntivi degli errori di validazione (opzionale).
     *
     * @return JsonResponse
     */
    protected function error(string $message, int $status = Response::HTTP_BAD_REQUEST, mixed $errors = null): JsonResponse
    {
        $payload = [
            'success' => false,
            'message' => $message,
        ];

        if ($errors !== null) {
            $payload['errors'] = $errors;
        }

        return response()->json($payload, $status);
    }

    /**
     * Risposta 204 No Content, usata dopo operazioni di eliminazione o azioni senza payload.
     *
     * @return JsonResponse
     */
    protected function noContent(): JsonResponse
    {
        return response()->json(null, Response::HTTP_NO_CONTENT);
    }
}
