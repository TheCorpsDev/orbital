<?php

namespace App\Enums;

/**
 * Ambito dei repository concessi alla GitHub App durante l'installazione.
 */
enum RepositorySelection: string
{
    case All = 'all';
    case Selected = 'selected';
}
