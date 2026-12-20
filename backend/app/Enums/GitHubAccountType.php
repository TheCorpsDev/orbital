<?php

namespace App\Enums;

/**
 * Tipo di account GitHub su cui è installata la GitHub App.
 */
enum GitHubAccountType: string
{
    case User = 'User';
    case Organization = 'Organization';
}
