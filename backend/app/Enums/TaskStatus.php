<?php

namespace App\Enums;

/**
 * Significato di una colonna della board: Da fare, In corso, In revisione, Fatto, Rilasciato.
 * Fatto e Rilasciato rendono il task completato.
 */
enum TaskStatus: string
{
    case Todo = 'todo';
    case InProgress = 'in_progress';
    case Review = 'review';
    case Done = 'done';
    case Released = 'released';

    /**
     * Etichetta localizzata della colonna.
     *
     * @return string
     */
    public function label(): string
    {
        return trans('enums.task_status.' . $this->value);
    }

    /**
     * Il task con questo stato è completato?
     *
     * @return bool
     */
    public function isCompleted(): bool
    {
        return in_array($this, self::completed(), true);
    }

    /**
     * Stati che rendono un task completato.
     *
     * @return list<self>
     */
    public static function completed(): array
    {
        return [self::Done, self::Released];
    }
}
