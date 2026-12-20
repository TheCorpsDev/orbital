<?php

namespace App\CQRS\Contracts\Attributes;

use Attribute;
use App\Enums\RealtimeTopic;

/**
 * Marca un Command che modifica dati mostrati in tempo reale.
 *
 * Il BroadcastChangesBehavior, dopo il commit della transazione, avvisa i dispositivi collegati
 * (WebSocket Reverb) che gli argomenti indicati sono cambiati, così il frontend li ricarica
 * anche quando la modifica arriva da un agente MCP, da Telegram o da un altro dispositivo.
 */
#[Attribute(Attribute::TARGET_CLASS)]
final readonly class BroadcastsChanges
{
    /** @var list<RealtimeTopic> */
    public array $topics;

    /**
     * Crea una nuova istanza.
     *
     * @param RealtimeTopic ...$topics Argomenti modificati dal comando.
     */
    public function __construct(RealtimeTopic ...$topics)
    {
        $this->topics = array_values($topics);
    }
}
