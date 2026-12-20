<?php

namespace App\Exceptions\Auth;

use RuntimeException;

/**
 * L'account GitHub che ha tentato l'accesso non è nell'allowlist di Orbital.
 */
class AccountNotAllowedException extends RuntimeException {}
