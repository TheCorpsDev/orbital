<?php

namespace App\Support\Tasks;

use App\Models\Task;
use Illuminate\Database\Eloquent\Builder;

/**
 * A chi appartiene una board: generale (nessuno), un progetto o un'area.
 * Le colonne generali non hanno né progetto né area.
 */
final readonly class BoardOwner
{
    /**
     * Crea una nuova istanza.
     *
     * @param int|null $projectId Progetto.
     * @param int|null $areaId Area.
     */
    public function __construct(
        public ?int $projectId = null,
        public ?int $areaId = null,
    ) {}

    /**
     * Board generale.
     *
     * @return self
     */
    public static function general(): self
    {
        return new self;
    }

    /**
     * Board di un progetto.
     *
     * @param int $projectId Progetto.
     *
     * @return self
     */
    public static function project(int $projectId): self
    {
        return new self(projectId: $projectId);
    }

    /**
     * Board di un'area.
     *
     * @param int $areaId Area.
     *
     * @return self
     */
    public static function area(int $areaId): self
    {
        return new self(areaId: $areaId);
    }

    /**
     * Board a cui appartiene un task.
     *
     * @param Task $task Task.
     *
     * @return self
     */
    public static function of(Task $task): self
    {
        return new self($task->project_id, $task->area_id);
    }

    /**
     * Da valori opzionali (progetto ha la precedenza sull'area).
     *
     * @param int|null $projectId Progetto.
     * @param int|null $areaId Area.
     *
     * @return self
     */
    public static function from(?int $projectId, ?int $areaId): self
    {
        return $projectId !== null ? self::project($projectId) : ($areaId !== null ? self::area($areaId) : self::general());
    }

    /**
     * È la board generale?
     *
     * @return bool
     */
    public function isGeneral(): bool
    {
        return $this->projectId === null && $this->areaId === null;
    }

    /**
     * È la stessa board?
     *
     * @param self $other Altra board.
     *
     * @return bool
     */
    public function is(self $other): bool
    {
        return $this->projectId === $other->projectId && $this->areaId === $other->areaId;
    }

    /**
     * Limita una query di colonne (o di task) a questa board.
     *
     * @template TModel of \Illuminate\Database\Eloquent\Model
     *
     * @param Builder<TModel> $query Query.
     *
     * @return Builder<TModel>
     */
    public function scope(Builder $query): Builder
    {
        return $query->where('project_id', $this->projectId)->where('area_id', $this->areaId);
    }
}
