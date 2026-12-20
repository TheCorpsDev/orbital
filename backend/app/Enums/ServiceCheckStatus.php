<?php

namespace App\Enums;

/**
 * Stato di un singolo check di salute su un servizio dipendente.
 */
enum ServiceCheckStatus: string
{
    case Ok = 'ok';
    case Error = 'error';
}
