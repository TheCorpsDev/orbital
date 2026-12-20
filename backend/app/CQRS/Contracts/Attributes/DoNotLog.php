<?php

namespace App\CQRS\Contracts\Attributes;

use Attribute;

/**
 * Marca un Command o una Query come esclusi dal log delle operazioni.
 *
 * Il LoggingBehavior salta completamente la registrazione quando questo attributo
 * è presente sulla classe. Utile per operazioni ad alta frequenza e prive di valore
 * di audit, come gli health check periodici o la sincronizzazione schedulata.
 */
#[Attribute(Attribute::TARGET_CLASS)]
final class DoNotLog {}
