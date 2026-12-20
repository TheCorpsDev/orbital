<?php

namespace App\Support\Tasks;

use App\Models\Area;
use App\Models\Project;
use App\Models\Setting;
use App\Enums\TaskStatus;
use App\Models\BoardColumn;
use Illuminate\Database\Eloquent\Collection;

/**
 * Regole delle board: un progetto o un'area usa le colonne proprie se ne ha, altrimenti quelle
 * generali. Quando un task cambia board si sposta nella colonna con lo stesso significato.
 * Dove si passa un intero si intende un progetto (compatibilità con le chiamate esistenti).
 */
final class Boards
{
    /** Chiave in settings del nome della board generale. */
    public const string SETTING_NAME = 'board_name';

    /**
     * Normalizza il proprietario: un intero è un progetto, null la board generale.
     *
     * @param BoardOwner|int|null $owner Proprietario.
     *
     * @return BoardOwner
     */
    public static function owner(BoardOwner|int|null $owner): BoardOwner
    {
        return match (true) {
            $owner instanceof BoardOwner => $owner,
            is_int($owner) => BoardOwner::project($owner),
            default => BoardOwner::general(),
        };
    }

    /**
     * La board (progetto o area) ha colonne proprie?
     *
     * @param BoardOwner|int $owner Progetto o area.
     *
     * @return bool
     */
    public static function hasOwn(BoardOwner|int $owner): bool
    {
        $owner = self::owner($owner);

        return ! $owner->isGeneral() && $owner->scope(BoardColumn::query())->exists();
    }

    /**
     * Board che fornisce davvero le colonne: la propria se personalizzata, altrimenti la generale.
     *
     * @param BoardOwner|int|null $owner Progetto, area o generale.
     *
     * @return BoardOwner
     */
    public static function effective(BoardOwner|int|null $owner): BoardOwner
    {
        $owner = self::owner($owner);

        return self::hasOwn($owner) ? $owner : BoardOwner::general();
    }

    /**
     * Colonne della board: proprie se personalizzata, altrimenti generali.
     *
     * @param BoardOwner|int|null $owner Progetto, area o null per la board generale.
     *
     * @return Collection<int, BoardColumn>
     */
    public static function columns(BoardOwner|int|null $owner = null): Collection
    {
        return self::effective($owner)->scope(BoardColumn::query())
            ->orderBy('position')
            ->orderBy('id')
            ->get();
    }

    /**
     * Prima colonna della board con un certo significato (o la prima in assoluto).
     *
     * @param BoardOwner|int|null $owner Progetto o area.
     * @param TaskStatus $category Significato cercato.
     *
     * @return BoardColumn
     */
    public static function columnFor(BoardOwner|int|null $owner, TaskStatus $category): BoardColumn
    {
        $columns = self::columns($owner);

        return $columns->first(fn (BoardColumn $c) => $c->category === $category) ?? $columns->firstOrFail();
    }

    /**
     * Colonna effettiva per un task: quella scelta se appartiene alla sua board, altrimenti
     * quella con lo stesso significato.
     *
     * @param BoardOwner|int|null $owner Progetto o area del task.
     * @param BoardColumn $target Colonna scelta (anche di un'altra board).
     *
     * @return BoardColumn
     */
    public static function resolve(BoardOwner|int|null $owner, BoardColumn $target): BoardColumn
    {
        $effective = self::effective($owner);
        $belongs = $target->project_id === $effective->projectId && $target->area_id === $effective->areaId;

        return $belongs ? $target : self::columnFor($owner, $target->category);
    }

    /**
     * Il task di questa board può stare nella colonna scelta? Sì se la colonna è della sua board
     * oppure se la sua board ha una colonna con lo stesso significato (le altre colonne non esistono per lui).
     *
     * @param BoardOwner|int|null $owner Progetto o area del task.
     * @param BoardColumn $target Colonna scelta (anche di un'altra board).
     *
     * @return bool
     */
    public static function accepts(BoardOwner|int|null $owner, BoardColumn $target): bool
    {
        $effective = self::effective($owner);

        if ($target->project_id === $effective->projectId && $target->area_id === $effective->areaId) {
            return true;
        }

        return self::columns($owner)->contains(fn (BoardColumn $c) => $c->category === $target->category);
    }

    /**
     * Nome della board: del progetto se impostato, dell'area, altrimenti quello generale.
     *
     * @param Project|Area|null $owner Progetto o area, null per la board generale.
     *
     * @return string
     */
    public static function name(Project|Area|null $owner = null): string
    {
        return match (true) {
            $owner instanceof Area => $owner->name,
            default => $owner?->board_name ?: (string) Setting::read(self::SETTING_NAME, trans('boards.default_name')),
        };
    }
}
