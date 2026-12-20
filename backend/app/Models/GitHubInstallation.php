<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use App\Enums\GitHubAccountType;
use App\Enums\RepositorySelection;
use Illuminate\Database\Eloquent\Model;
use Database\Factories\GitHubInstallationFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;

/**
 * Installazione della GitHub App su un account utente o su un'organizzazione.
 *
 * @property int $id
 * @property int $github_id
 * @property string $account_login
 * @property GitHubAccountType $account_type
 * @property string|null $account_avatar_url
 * @property RepositorySelection $repository_selection
 * @property CarbonImmutable|null $suspended_at
 * @property CarbonImmutable|null $repositories_synced_at
 */
#[Fillable(['github_id', 'account_login', 'account_type', 'account_avatar_url', 'repository_selection', 'suspended_at', 'repositories_synced_at'])]
class GitHubInstallation extends Model
{
    /** @use HasFactory<GitHubInstallationFactory> */
    use HasFactory;

    protected $table = 'github_installations';

    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'account_type' => GitHubAccountType::class,
            'repository_selection' => RepositorySelection::class,
            'suspended_at' => 'datetime',
            'repositories_synced_at' => 'datetime',
        ];
    }

    /**
     * Repository accessibili tramite questa installazione.
     *
     * @return HasMany<Repository, $this>
     */
    public function repositories(): HasMany
    {
        return $this->hasMany(Repository::class, 'github_installation_id');
    }
}
