<?php

namespace App\Enums;

/**
 * Priorità di un task.
 */
enum TaskPriority: string
{
    case High = 'high';
    case Medium = 'medium';
    case Low = 'low';

    /**
     * Etichetta localizzata della priorità.
     *
     * @return string
     */
    public function label(): string
    {
        return trans('enums.task_priority.' . $this->value);
    }

    /**
     * Rango della priorità per l'ordinamento: la più alta viene prima.
     *
     * @return int
     */
    public function rank(): int
    {
        return match ($this) {
            self::High => 0,
            self::Medium => 1,
            self::Low => 2,
        };
    }
}
