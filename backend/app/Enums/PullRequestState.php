<?php

namespace App\Enums;

/**
 * Stato di una pull request.
 */
enum PullRequestState: string
{
    case Open = 'open';
    case Closed = 'closed';
    case Merged = 'merged';
}
