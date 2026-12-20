<?php

namespace App\Models;

use App\Enums\GroupColor;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * Progetto: nome, colore, logo, insiemi, board e task; contiene uno o più repository con un ruolo.
 *
 * @property int $id
 * @property string $name
 * @property string|null $description
 * @property GroupColor|null $color
 * @property string|null $logo_path
 * @property string|null $board_name
 * @property int $position
 * @property CarbonImmutable $created_at
 * @property CarbonImmutable $updated_at
 * @property-read Collection<int, Repository> $repositories
 * @property-read Collection<int, Group> $groups
 */
#[Fillable(['name', 'description', 'color', 'logo_path', 'board_name', 'position'])]
class Project extends Model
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
        ];
    }

    /**
     * Repository del progetto, prima quello di codice.
     *
     * @return HasMany<Repository, $this>
     */
    public function repositories(): HasMany
    {
        return $this->hasMany(Repository::class)->with('role')->orderByDesc(RepositoryRole::query()->select('is_main')->whereColumn('repository_roles.id', 'repositories.project_role_id'))->orderBy('name');
    }

    /**
     * Insiemi a cui appartiene il progetto.
     *
     * @return BelongsToMany<Group, $this>
     */
    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(Group::class)->orderBy('position');
    }

    /**
     * Task del progetto.
     *
     * @return HasMany<Task, $this>
     */
    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    /**
     * Colonne proprie della board del progetto (vuoto se eredita quelle generali).
     *
     * @return HasMany<BoardColumn, $this>
     */
    public function boardColumns(): HasMany
    {
        return $this->hasMany(BoardColumn::class)->orderBy('position')->orderBy('id');
    }

    /**
     * Progetti con almeno un repository visibile (seguito e non archiviato in Orbital).
     *
     * @param Builder<Project> $query Query da filtrare.
     *
     * @return void
     */
    #[Scope]
    protected function visible(Builder $query): void
    {
        $query->whereHas('repositories', fn (Builder $q) => $q->where('is_followed', true)->whereNull('archived_in_orbital_at'));
    }
}
