<?php

namespace Database\Factories;

use App\Models\Issue;
use App\Enums\IssueState;
use App\Models\Repository;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Factory delle issue.
 *
 * @extends Factory<Issue>
 */
class IssueFactory extends Factory
{
    /**
     * Stato di default del modello.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $number = fake()->unique()->numberBetween(1, 99_999);

        return [
            'repository_id' => Repository::factory()->followed(),
            'github_id' => fake()->unique()->numberBetween(1, 999_999_999),
            'number' => $number,
            'title' => 'Orari sbagliati con il cambio dell’ora legale',
            'state' => IssueState::Open,
            'author_login' => 'cliente',
            'labels' => ['bug'],
            'comments_count' => 2,
            'html_url' => 'https://github.com/o/r/issues/' . $number,
            'opened_at' => now()->subDay(),
            'github_updated_at' => now()->subDay(),
        ];
    }
}
