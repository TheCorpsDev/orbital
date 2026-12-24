<?php

namespace App\Models;

use App\Enums\IssueState;
use Carbon\CarbonImmutable;
use Database\Factories\IssueFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;

/**
 * Issue di un repository seguito.
 *
 * @property int $id
 * @property int $repository_id
 * @property int $github_id
 * @property int $number
 * @property string $title
 * @property string|null $body
 * @property IssueState $state
 * @property string|null $author_login
 * @property list<string>|null $labels
 * @property int $comments_count
 * @property string $html_url
 * @property CarbonImmutable|null $opened_at
 * @property CarbonImmutable|null $github_updated_at
 * @property CarbonImmutable|null $closed_at
 * @property-read Repository $repository
 */
#[Fillable([
    'repository_id', 'github_id', 'number', 'title', 'body', 'state', 'author_login', 'labels', 'comments_count',
    'html_url', 'opened_at', 'github_updated_at', 'closed_at',
])]
class Issue extends Model
{
    /** @use HasFactory<IssueFactory> */
    use HasFactory;

    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'state' => IssueState::class,
            'labels' => 'array',
            'opened_at' => 'datetime',
            'github_updated_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    /**
     * Repository della issue.
     *
     * @return BelongsTo<Repository, $this>
     */
    public function repository(): BelongsTo
    {
        return $this->belongsTo(Repository::class);
    }

    /**
     * Tutte le colonne tranne il testo, che gli elenchi non mostrano e che può pesare decine di KB a riga.
     *
     * @param Builder<Issue> $query Query da alleggerire.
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
     * Task collegato (al più uno mostrato).
     *
     * @return HasOne<Task, $this>
     */
    public function task(): HasOne
    {
        return $this->hasOne(Task::class)->latestOfMany();
    }
}
