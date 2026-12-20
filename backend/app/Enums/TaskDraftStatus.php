<?php

namespace App\Enums;

/**
 * Stato di una bozza di task dettata: in attesa di conferma, creata o annullata.
 */
enum TaskDraftStatus: string
{
    case Pending = 'pending';
    case Created = 'created';
    case Cancelled = 'cancelled';
}
