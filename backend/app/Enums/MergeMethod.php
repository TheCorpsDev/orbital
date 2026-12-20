<?php

namespace App\Enums;

/**
 * Metodo di merge di una pull request (valori dell'API GitHub).
 */
enum MergeMethod: string
{
    case Squash = 'squash';
    case Merge = 'merge';
    case Rebase = 'rebase';
}
