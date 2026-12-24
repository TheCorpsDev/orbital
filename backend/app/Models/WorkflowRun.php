<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Database\Factories\WorkflowRunFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;

/**
 * Esecuzione di un workflow GitHub Actions.
 *
 * @property int $id
 * @property int $repository_id
 * @property int $github_id
 * @property int|null $workflow_id
 * @property string $workflow_name
 * @property string|null $workflow_path
 * @property int $run_number
 * @property int $run_attempt
 * @property string $event
 * @property string $status
 * @property string|null $conclusion
 * @property string|null $head_branch
 * @property string $head_sha
 * @property string $display_title
 * @property string|null $actor_login
 * @property string $html_url
 * @property int|null $pull_request_number
 * @property CarbonImmutable|null $run_started_at
 * @property CarbonImmutable|null $github_updated_at
 * @property int|null $duration_seconds
 * @property-read Repository $repository
 */
#[Fillable([
    'repository_id', 'github_id', 'workflow_id', 'workflow_name', 'workflow_path', 'run_number', 'run_attempt', 'event',
    'status', 'conclusion', 'head_branch', 'head_sha', 'display_title', 'actor_login', 'html_url',
    'pull_request_number', 'run_started_at', 'github_updated_at', 'duration_seconds',
])]
class WorkflowRun extends Model
{
    /** @use HasFactory<WorkflowRunFactory> */
    use HasFactory;

    /** Esito di un'esecuzione riuscita. */
    public const string CONCLUSION_SUCCESS = 'success';

    /** Esiti considerati falliti. */
    public const array FAILED_CONCLUSIONS = ['failure', 'timed_out', 'startup_failure'];

    /** Stato di un'esecuzione conclusa. */
    public const string STATUS_COMPLETED = 'completed';

    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'run_started_at' => 'datetime',
            'github_updated_at' => 'datetime',
        ];
    }

    /**
     * Repository dell'esecuzione.
     *
     * @return BelongsTo<Repository, $this>
     */
    public function repository(): BelongsTo
    {
        return $this->belongsTo(Repository::class);
    }

    /**
     * Esito sintetico per i colori del design: ok, fail, run (in corso) o skip.
     *
     * @return string
     */
    public function outcome(): string
    {
        return self::outcomeOf($this->status, $this->conclusion);
    }

    /**
     * Esito sintetico di una riga letta senza creare il modello.
     *
     * @param string $status Stato dell'esecuzione.
     * @param string|null $conclusion Conclusione, null se ancora in corso.
     *
     * @return string
     */
    public static function outcomeOf(string $status, ?string $conclusion): string
    {
        if ($status !== self::STATUS_COMPLETED) {
            return 'run';
        }

        if ($conclusion === self::CONCLUSION_SUCCESS) {
            return 'ok';
        }

        return in_array($conclusion, self::FAILED_CONCLUSIONS, true) ? 'fail' : 'skip';
    }
}
