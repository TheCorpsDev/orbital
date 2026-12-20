<?php

namespace App\Models;

use App\Enums\GroupColor;
use App\Enums\TaskStatus;
use Illuminate\Database\Eloquent\Model;
use Database\Factories\BoardColumnFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;

/**
 * Colonna della board. Senza repository è una colonna generale; la categoria dice cosa
 * significa (Da fare, In corso, In revisione, Fatto) e diventa lo stato dei suoi task.
 *
 * @property int $id
 * @property int|null $project_id
 * @property int|null $area_id
 * @property string $name
 * @property TaskStatus $category
 * @property GroupColor|null $color
 * @property int $position
 * @property-read Project|null $project
 */
#[Fillable(['project_id', 'area_id', 'name', 'category', 'color', 'position'])]
class BoardColumn extends Model
{
    /** @use HasFactory<BoardColumnFactory> */
    use HasFactory;

    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'category' => TaskStatus::class,
            'color' => GroupColor::class,
            'position' => 'integer',
        ];
    }

    /**
     * Progetto della colonna (null per le colonne generali).
     *
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * Task nella colonna.
     *
     * @return HasMany<Task, $this>
     */
    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }
}
