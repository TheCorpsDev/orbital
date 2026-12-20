<?php

namespace App\Enums;

/**
 * Canale di consegna di un avviso oltre alla notifica in app.
 */
enum NotificationChannel: string
{
    case Telegram = 'telegram';
    case Push = 'push';
    case Email = 'email';
}
