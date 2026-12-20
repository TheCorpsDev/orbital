<?php

namespace App\Mcp\Tools;

use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Tool;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Base degli strumenti di Orbital: risposte in JSON compatto.
 */
abstract class OrbitalTool extends Tool
{
    /**
     * Risposta JSON per l'agente.
     *
     * @param mixed $data Dati da restituire.
     *
     * @return Response
     */
    protected function json(mixed $data): Response
    {
        return Response::json($data);
    }

    /**
     * Converte una risorsa API (o una collezione) in array semplice, identico al JSON che riceve il frontend.
     *
     * @param JsonResource $resource Risorsa.
     *
     * @return array<mixed>
     */
    protected function resolve(JsonResource $resource): array
    {
        return (array) json_decode((string) json_encode($resource->resolve(request())), true);
    }
}
