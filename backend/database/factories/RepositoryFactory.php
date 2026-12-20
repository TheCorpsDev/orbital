<?php

namespace Database\Factories;

use App\Models\Repository;
use App\Models\GitHubInstallation;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Factory dei repository GitHub.
 *
 * @extends Factory<Repository>
 */
class RepositoryFactory extends Factory
{
    /**
     * Stato di default del modello.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->unique()->slug(2);

        return [
            'github_installation_id' => GitHubInstallation::factory(),
            'github_id' => fake()->unique()->numberBetween(1000, 99_999_999),
            'owner' => 'octocat',
            'name' => $name,
            'full_name' => 'octocat/' . $name,
            'description' => null,
            'is_private' => true,
            'is_archived' => false,
            'language' => 'PHP',
            'default_branch' => 'main',
            'html_url' => 'https://github.com/octocat/' . $name,
            'pushed_at' => now(),
            'is_followed' => false,
        ];
    }

    /**
     * Repository seguito (visibile in Panoramica).
     *
     * @return static
     */
    public function followed(): static
    {
        return $this->state(fn (array $attributes) => ['is_followed' => true]);
    }
}
