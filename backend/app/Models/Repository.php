<?php

namespace App\Models;

use App\Enums\MergeMethod;
use Carbon\CarbonImmutable;
use App\Support\Projects\Projects;
use Illuminate\Database\Eloquent\Model;
use Database\Factories\RepositoryFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;

/**
 * Repository GitHub accessibile tramite la GitHub App.
 *
 * @property int $id
 * @property int $github_installation_id
 * @property int $github_id
 * @property string $owner
 * @property string $name
 * @property string $full_name
 * @property string|null $description
 * @property bool $is_private
 * @property bool $is_archived
 * @property string|null $language
 * @property string $default_branch
 * @property string $html_url
 * @property CarbonImmutable|null $pushed_at
 * @property bool $is_followed
 * @property string|null $latest_release_tag
 * @property int|null $security_alerts_count
 * @property CarbonImmutable|null $activity_synced_at
 * @property bool $auto_merge
 * @property bool $telegram_alerts
 * @property bool $group_dependabot
 * @property bool $follow_deploy
 * @property MergeMethod $merge_method
 * @property string|null $deploy_workflow
 * @property CarbonImmutable|null $archived_in_orbital_at
 * @property int|null $project_id
 * @property int|null $project_role_id
 * @property-read GitHubInstallation $installation
 * @property-read Project|null $project
 */
#[Fillable(['github_installation_id', 'github_id', 'owner', 'name', 'full_name', 'description', 'is_private', 'is_archived', 'language', 'default_branch', 'html_url', 'pushed_at', 'is_followed', 'latest_release_tag', 'security_alerts_count', 'activity_synced_at', 'auto_merge', 'telegram_alerts', 'group_dependabot', 'follow_deploy', 'merge_method', 'deploy_workflow', 'archived_in_orbital_at', 'project_id', 'project_role_id'])]
class Repository extends Model
{
    /** @use HasFactory<RepositoryFactory> */
    use HasFactory;

    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_private' => 'boolean',
            'is_archived' => 'boolean',
            'is_followed' => 'boolean',
            'pushed_at' => 'datetime',
            'activity_synced_at' => 'datetime',
            'auto_merge' => 'boolean',
            'telegram_alerts' => 'boolean',
            'group_dependabot' => 'boolean',
            'follow_deploy' => 'boolean',
            'merge_method' => MergeMethod::class,
            'archived_in_orbital_at' => 'datetime',
        ];
    }

    /**
     * Installazione della GitHub App da cui proviene il repository.
     *
     * @return BelongsTo<GitHubInstallation, $this>
     */
    public function installation(): BelongsTo
    {
        return $this->belongsTo(GitHubInstallation::class, 'github_installation_id');
    }

    /**
     * Solo i repository seguiti hanno un progetto: seguirne uno ne crea uno con il suo nome, smettere di seguirlo
     * lo toglie dal progetto (che sparisce se resta vuoto e senza task).
     *
     * @return void
     */
    protected static function booted(): void
    {
        static::saving(function (Repository $repository): void {
            $repository->project_role_id ??= RepositoryRole::mainId();

            if ($repository->is_followed && $repository->project_id === null) {
                $repository->project_id = Project::create(['name' => $repository->name, 'description' => $repository->description, 'position' => (int) Project::query()->max('position') + 1])->id;
            }
        });

        static::saved(function (Repository $repository): void {
            if ($repository->wasChanged('is_followed') && ! $repository->is_followed) {
                Projects::release($repository);
            }
        });
    }

    /**
     * Ruolo del repository nel suo progetto.
     *
     * @return BelongsTo<RepositoryRole, $this>
     */
    public function role(): BelongsTo
    {
        return $this->belongsTo(RepositoryRole::class, 'project_role_id');
    }

    /**
     * Progetto a cui appartiene il repository.
     *
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * Limita la query ai repository seguiti.
     *
     * @param Builder<Repository> $query Query da filtrare.
     *
     * @return void
     */
    #[Scope]
    protected function followed(Builder $query): void
    {
        $query->where('is_followed', true);
    }

    /**
     * Pull request del repository.
     *
     * @return HasMany<PullRequest, $this>
     */
    public function pullRequests(): HasMany
    {
        return $this->hasMany(PullRequest::class);
    }

    /**
     * Esecuzioni dei workflow del repository.
     *
     * @return HasMany<WorkflowRun, $this>
     */
    public function workflowRuns(): HasMany
    {
        return $this->hasMany(WorkflowRun::class);
    }

    /**
     * Issue del repository.
     *
     * @return HasMany<Issue, $this>
     */
    public function issues(): HasMany
    {
        return $this->hasMany(Issue::class);
    }

    /**
     * Repository mostrati in Panoramica: seguiti e non archiviati in Orbital.
     *
     * @param Builder<Repository> $query Query da filtrare.
     *
     * @return void
     */
    #[Scope]
    protected function visible(Builder $query): void
    {
        $query->where('is_followed', true)->whereNull('archived_in_orbital_at');
    }
}
