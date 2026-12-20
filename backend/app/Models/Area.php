<?php

namespace App\Models;

use App\Enums\GroupColor;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Attributes\Fillable;

/**
 * Area: una board senza repository GitHub (es. VPS, Generale) che contiene solo task.
 *
 * @property int $id
 * @property string $name
 * @property GroupColor|null $color
 * @property int $position
 * @property bool $is_default
 * @property CarbonImmutable $created_at
 * @property CarbonImmutable $updated_at
 */
#[Fillable(['name', 'color', 'position', 'is_default'])]
class Area extends Model
{
    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'color' => GroupColor::class,
            'position' => 'integer',
            'is_default' => 'boolean',
        ];
    }

    /**
     * Task dell'area.
     *
     * @return HasMany<Task, $this>
     */
    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    /**
     * Colonne proprie dell'area (vuoto se usa quelle generali).
     *
     * @return HasMany<BoardColumn, $this>
     */
    public function boardColumns(): HasMany
    {
        return $this->hasMany(BoardColumn::class);
    }
}
