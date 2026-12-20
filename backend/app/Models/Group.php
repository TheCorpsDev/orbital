<?php

namespace App\Models;

use App\Enums\LabelIcon;
use App\Enums\GroupColor;
use Database\Factories\GroupFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * Insieme di progetti (es. Personali, Clienti): filtro trasversale in tutta l'app.
 *
 * @property int $id
 * @property string $name
 * @property GroupColor $color
 * @property LabelIcon $icon
 * @property string|null $description
 * @property int $position
 */
#[Fillable(['name', 'color', 'icon', 'description', 'position'])]
class Group extends Model
{
    /** @use HasFactory<GroupFactory> */
    use HasFactory;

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
        ];
    }

    /**
     * Progetti che fanno parte dell'insieme.
     *
     * @return BelongsToMany<Project, $this>
     */
    public function projects(): BelongsToMany
    {
        return $this->belongsToMany(Project::class);
    }
}
