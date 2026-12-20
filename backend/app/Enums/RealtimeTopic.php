<?php

namespace App\Enums;

/**
 * Argomento di un aggiornamento in tempo reale: dice al frontend quali dati ricaricare.
 */
enum RealtimeTopic: string
{
    case Tasks = 'tasks';
    case Boards = 'boards';
    case Projects = 'projects';
    case Uptime = 'uptime';
}
