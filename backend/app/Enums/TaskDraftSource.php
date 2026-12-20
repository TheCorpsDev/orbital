<?php

namespace App\Enums;

/**
 * Da dove arriva una bozza di task dettata.
 */
enum TaskDraftSource: string
{
    case App = 'app';
    case Telegram = 'telegram';
}
