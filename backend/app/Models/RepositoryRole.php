<?php

namespace App\Models;

use App\Enums\LabelIcon;
use App\Enums\GroupColor;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Attributes\Fillable;

/**
 * Ruolo di un repository dentro il suo progetto (Codice, Deploy, Documentazione… o creato dall'utente).
 *
 * @property int $id
 * @property string $name
 * @property GroupColor $color
 * @property LabelIcon $icon
 * @property string|null $description
 * @property int $position
 * @property bool $is_main
 * @property CarbonImmutable $created_at
 * @property CarbonImmutable $updated_at
 */
#[Fillable(['name', 'color', 'icon', 'description', 'position', 'is_main'])]
class RepositoryRole extends Model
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
            'icon' => LabelIcon::class,
            'position' => 'integer',
            'is_main' => 'boolean',
        ];
    }

    /**
     * Repository con questo ruolo.
     *
     * @return HasMany<Repository, $this>
     */
    public function repositories(): HasMany
    {
        return $this->hasMany(Repository::class, 'project_role_id');
    }

    /**
     * Ruolo principale: il repository con questo ruolo fa da riferimento del progetto.
     *
     * @return int|null
     */
    public static function mainId(): ?int
    {
        return static::query()->where('is_main', true)->value('id');
    }
}
