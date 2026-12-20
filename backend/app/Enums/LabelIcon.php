<?php

namespace App\Enums;

/**
 * Icona scelta per un ruolo dei repository o per un tag: le 32 icone del selettore di Impostazioni.
 * Il frontend associa a ogni valore il suo tracciato.
 */
enum LabelIcon: string
{
    case Layers = 'layers';
    case Terminal = 'terminal';
    case Rocket = 'rocket';
    case Copy = 'copy';
    case Server = 'server';
    case Globe = 'globe';
    case Box = 'box';
    case Shield = 'shield';
    case Tag = 'tag';
    case Folder = 'folder';
    case Bug = 'bug';
    case Zap = 'zap';
    case Key = 'key';
    case Star = 'star';
    case Users = 'users';
    case Mail = 'mail';
    case Cal = 'cal';
    case Image = 'image';
    case Flag = 'flag';
    case Spark = 'spark';
    case Phone = 'phone';
    case Monitor = 'monitor';
    case Bot = 'bot';
    case Play = 'play';
    case Board = 'board';
    case Merge = 'merge';
    case Branch = 'branch';
    case Lock = 'lock';
    case Archive = 'archive';
    case Hash = 'hash';
    case Eye = 'eye';
    case Bell = 'bell';
}
