<?php

namespace App\Enums;

/**
 * Stato di una issue.
 */
enum IssueState: string
{
    case Open = 'open';
    case Closed = 'closed';
}
