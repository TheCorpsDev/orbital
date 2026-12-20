<?php

namespace App\Enums;

/**
 * Tipo di un task: correzione di un problema o nuova funzionalità.
 */
enum TaskType: string
{
    case Fix = 'fix';
    case Feature = 'feature';

    /**
     * Etichetta localizzata del tipo.
     *
     * @return string
     */
    public function label(): string
    {
        return trans('enums.task_type.' . $this->value);
    }
}
