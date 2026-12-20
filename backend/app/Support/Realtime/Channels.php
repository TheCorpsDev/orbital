<?php

namespace App\Support\Realtime;

/**
 * Nomi dei canali e degli eventi del tempo reale (Reverb), condivisi con il frontend.
 */
final class Channels
{
    /** Broadcaster che attiva il tempo reale (config broadcasting.default). */
    public const string DRIVER = 'reverb';

    /** Canale privato dello spazio di lavoro dell'account (Echo lo chiama senza il prefisso «private-»). */
    public const string WORKSPACE = 'orbital.workspace';

    /** Evento trasmesso quando cambiano task o board. */
    public const string WORKSPACE_CHANGED = 'workspace.changed';
}
