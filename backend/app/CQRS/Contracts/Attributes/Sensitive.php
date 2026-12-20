<?php

namespace App\CQRS\Contracts\Attributes;

use Attribute;

/**
 * Marca una property di un Command o di una Query come dato sensibile.
 *
 * Il LoggingBehavior sostituisce il valore con [CENSORED] prima di scrivere il log.
 * Da usare su password, token, segreti di webhook e chiavi private.
 */
#[Attribute(Attribute::TARGET_PROPERTY)]
final class Sensitive {}
