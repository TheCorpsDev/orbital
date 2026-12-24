<?php

namespace App\Models;

use App\Enums\CiStatus;
use App\Enums\UpdateType;
use Carbon\CarbonImmutable;
use App\Enums\PullRequestState;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Database\Factories\PullRequestFactory;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;

/**
 * Pull request di un repository seguito; per quelle di Dependabot anche pacchetto, versioni e tipo di aggiornamento.
 *
 * @property int $id
 * @property int $repository_id
 * @property int $github_id
 * @property string|null $node_id
 * @property int $number
 * @property string $title
 * @property string|null $body
 * @property string|null $author_login
 * @property bool $is_dependabot
 * @property bool $is_draft
 * @property PullRequestState $state
 * @property string $head_ref
 * @property string|null $head_repo
 * @property string $head_sha
 * @property string $base_ref
 * @property string $html_url
 * @property string|null $dependency_name
 * @property string|null $dependency_from
 * @property string|null $dependency_to
 * @property UpdateType|null $update_type
 * @property string|null $ecosystem
 * @property CiStatus $ci_status
 * @property string|null $mergeable_state
 * @property int|null $additions
 * @property int|null $deletions
 * @property int|null $changed_files
 * @property int $comments_count
 * @property list<string>|null $labels
 * @property bool $auto_merge_enabled
 * @property CarbonImmutable|null $opened_at
 * @property CarbonImmutable|null $github_updated_at
 * @property CarbonImmutable|null $merged_at
 * @property CarbonImmutable|null $closed_at
 * @property CarbonImmutable|null $ready_notified_at
 * @property-read Repository $repository
 */
#[Fillable([
    'repository_id', 'github_id', 'node_id', 'number', 'title', 'body', 'author_login', 'is_dependabot', 'is_draft', 'state',
    'head_ref', 'head_repo', 'head_sha', 'base_ref', 'html_url', 'dependency_name', 'dependency_from', 'dependency_to',
    'update_type', 'ecosystem', 'ci_status', 'mergeable_state', 'additions', 'deletions', 'changed_files',
    'comments_count', 'labels', 'auto_merge_enabled', 'opened_at', 'github_updated_at', 'merged_at', 'closed_at', 'ready_notified_at',
])]
class PullRequest extends Model
{
    /** @use HasFactory<PullRequestFactory> */
    use HasFactory;

    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_dependabot' => 'boolean',
            'is_draft' => 'boolean',
            'state' => PullRequestState::class,
            'update_type' => UpdateType::class,
            'ci_status' => CiStatus::class,
            'labels' => 'array',
            'auto_merge_enabled' => 'boolean',
            'opened_at' => 'datetime',
            'github_updated_at' => 'datetime',
            'merged_at' => 'datetime',
            'closed_at' => 'datetime',
            'ready_notified_at' => 'datetime',
        ];
    }

    /**
     * Repository della pull request.
     *
     * @return BelongsTo<Repository, $this>
     */
    public function repository(): BelongsTo
    {
        return $this->belongsTo(Repository::class);
    }

    /**
     * Solo le pull request aperte.
     *
     * @param Builder<PullRequest> $query Query da filtrare.
     *
     * @return void
     */
    #[Scope]
    protected function open(Builder $query): void
    {
        $query->where('state', PullRequestState::Open);
    }

    /**
     * Tutte le colonne tranne il testo, che gli elenchi non mostrano e che può pesare decine di KB a riga.
     *
     * @param Builder<PullRequest> $query Query da alleggerire.
     *
     * @return void
     */
    #[Scope]
    protected function withoutBody(Builder $query): void
    {
        $columns = [$this->getKeyName(), ...array_diff($this->getFillable(), ['body'])];

        $query->select(array_map($this->qualifyColumn(...), $columns));
    }

    /**
     * Pronta al merge in blocco: Dependabot, CI verde, patch o minor.
     *
     * @return bool
     */
    public function isReadyToMerge(): bool
    {
        return $this->is_dependabot
            && $this->state === PullRequestState::Open
            && $this->ci_status === CiStatus::Success
            && $this->update_type !== UpdateType::Major;
    }

    /**
     * Task collegato (al più uno mostrato).
     *
     * @return HasOne<Task, $this>
     */
    public function task(): HasOne
    {
        return $this->hasOne(Task::class)->latestOfMany();
    }
}
