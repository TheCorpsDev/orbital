<?php

namespace Database\Factories;

use App\Enums\GitHubAccountType;
use App\Enums\RepositorySelection;
use App\Models\GitHubInstallation;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Factory delle installazioni della GitHub App.
 *
 * @extends Factory<GitHubInstallation>
 */
class GitHubInstallationFactory extends Factory
{
    protected $model = GitHubInstallation::class;

    /**
     * Stato di default del modello.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'github_id' => fake()->unique()->numberBetween(1000, 9_999_999),
            'account_login' => 'octocat',
            'account_type' => GitHubAccountType::User,
            'account_avatar_url' => null,
            'repository_selection' => RepositorySelection::Selected,
            'suspended_at' => null,
            'repositories_synced_at' => now(),
        ];
    }
}
