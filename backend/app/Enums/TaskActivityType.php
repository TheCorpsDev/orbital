<?php

namespace App\Enums;

/**
 * Tipo di voce nella cronologia "Attività" di un task.
 */
enum TaskActivityType: string
{
    case Created = 'created';
    case StatusChanged = 'status_changed';
    case PriorityChanged = 'priority_changed';
    case ChecklistCompleted = 'checklist_completed';
    case Linked = 'linked';
}
