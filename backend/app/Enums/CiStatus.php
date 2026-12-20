<?php

namespace App\Enums;

/**
 * Stato sintetico della CI di una pull request o di un progetto.
 */
enum CiStatus: string
{
    case Success = 'success';
    case Failure = 'failure';
    case Pending = 'pending';
    case None = 'none';
}
