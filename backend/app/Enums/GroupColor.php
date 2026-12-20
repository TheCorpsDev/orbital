<?php

namespace App\Enums;

/**
 * Colore di un insieme di progetti: gli otto campioni di Impostazioni › Insiemi.
 * Il frontend associa a ogni valore le tinte chiare e scure del design.
 */
enum GroupColor: string
{
    case Blue = 'blue';
    case Violet = 'violet';
    case Green = 'green';
    case Orange = 'orange';
    case Pink = 'pink';
    case Teal = 'teal';
    case Yellow = 'yellow';
    case Gray = 'gray';

    /**
     * Etichetta localizzata del colore.
     *
     * @return string
     */
    public function label(): string
    {
        return trans('enums.group_color.' . $this->value);
    }
}
