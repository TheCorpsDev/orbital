<?php

namespace App\Models;

use App\Enums\TaskType;
use App\Enums\TaskStatus;
use App\Enums\TaskPriority;
use Carbon\CarbonImmutable;
use Database\Factories\TaskFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;

/**
 * Task della board di un progetto, collegabile a una PR o a una issue.
 *
 * @property int $id
 * @property int|null $project_id
 * @property int|null $area_id
 * @property int|null $task_group_id
 * @property string $title
 * @property string|null $description
 * @property TaskStatus $status
 * @property int|null $board_column_id
 * @property TaskPriority $priority
 * @property TaskType $type
 * @property int $position
 * @property int|null $pull_request_id
 * @property int|null $issue_id
 * @property CarbonImmutable|null $completed_at
 * @property CarbonImmutable $created_at
 * @property-read Project|null $project
 * @property-read Area|null $area
 * @property-read TaskGroup|null $group
 * @property-read PullRequest|null $pullRequest
 * @property-read Issue|null $issue
 * @property-read BoardColumn|null $column
 * @property-read Collection<int, TaskAttachment> $attachments
 */
#[Fillable([
    'project_id', 'area_id', 'task_group_id', 'title', 'description', 'status', 'board_column_id', 'priority', 'type', 'position',
    'pull_request_id', 'issue_id', 'completed_at',
])]
class Task extends Model
{
    /** @use HasFactory<TaskFactory> */
    use HasFactory;

    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => TaskStatus::class,
            'priority' => TaskPriority::class,
            'type' => TaskType::class,
            'completed_at' => 'datetime',
        ];
    }

    /**
     * Dati mostrati sulle schede dei task: progetto con i tag, area, PR, issue e avanzamento della checklist.
     *
     * @param Builder<Task> $query Query dei task.
     *
     * @return void
     */
    public function scopeWithCardData(Builder $query): void
    {
        $query->with(['project.groups', 'area', 'pullRequest:id,number,title,state,ci_status', 'issue:id,number,title'])
            ->withCount(['checklist', 'checklist as checklist_done_count' => fn (Builder $q) => $q->where('done', true)]);
    }

    /**
     * Progetto del task.
     *
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * Pull request collegata.
     *
     * @return BelongsTo<PullRequest, $this>
     */
    public function pullRequest(): BelongsTo
    {
        return $this->belongsTo(PullRequest::class);
    }

    /**
     * Issue collegata.
     *
     * @return BelongsTo<Issue, $this>
     */
    public function issue(): BelongsTo
    {
        return $this->belongsTo(Issue::class);
    }

    /**
     * Voci della checklist in ordine.
     *
     * @return HasMany<TaskChecklistItem, $this>
     */
    public function checklist(): HasMany
    {
        return $this->hasMany(TaskChecklistItem::class)->orderBy('position')->orderBy('id');
    }

    /**
     * Cronologia delle attività, dalla più vecchia.
     *
     * @return HasMany<TaskActivity, $this>
     */
    public function activities(): HasMany
    {
        return $this->hasMany(TaskActivity::class)->orderBy('created_at')->orderBy('id');
    }

    /**
     * Area del task (se non appartiene a un progetto).
     *
     * @return BelongsTo<Area, $this>
     */
    public function area(): BelongsTo
    {
        return $this->belongsTo(Area::class);
    }

    /**
     * Gruppo delle copie create per più progetti.
     *
     * @return BelongsTo<TaskGroup, $this>
     */
    public function group(): BelongsTo
    {
        return $this->belongsTo(TaskGroup::class, 'task_group_id');
    }

    /**
     * File allegati, dal più vecchio.
     *
     * @return HasMany<TaskAttachment, $this>
     */
    public function attachments(): HasMany
    {
        return $this->hasMany(TaskAttachment::class)->orderBy('id');
    }

    /**
     * Colonna della board in cui si trova il task.
     *
     * @return BelongsTo<BoardColumn, $this>
     */
    public function column(): BelongsTo
    {
        return $this->belongsTo(BoardColumn::class, 'board_column_id');
    }
}
