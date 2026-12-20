<?php

namespace Database\Factories;

use App\Enums\CiStatus;
use App\Enums\UpdateType;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Enums\PullRequestState;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Factory delle pull request.
 *
 * @extends Factory<PullRequest>
 */
class PullRequestFactory extends Factory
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
            'title' => 'Prenotazioni ricorrenti per i corsi',
            'author_login' => 'octocat',
            'is_dependabot' => false,
            'is_draft' => false,
            'state' => PullRequestState::Open,
            'head_ref' => 'feature/' . $number,
            'head_sha' => fake()->sha1(),
            'base_ref' => 'main',
            'html_url' => 'https://github.com/o/r/pull/' . $number,
            'ci_status' => CiStatus::Success,
            'opened_at' => now()->subHours(2),
            'github_updated_at' => now()->subHour(),
        ];
    }

    /**
     * Pull request di Dependabot.
     *
     * @param UpdateType $type Tipo di aggiornamento.
     * @param CiStatus $ci Stato della CI.
     *
     * @return static
     */
    public function dependabot(UpdateType $type = UpdateType::Patch, CiStatus $ci = CiStatus::Success): static
    {
        return $this->state(fn () => [
            'title' => 'Bump axios from 1.7.7 to 1.7.9',
            'author_login' => 'dependabot[bot]',
            'is_dependabot' => true,
            'dependency_name' => 'axios',
            'dependency_from' => '1.7.7',
            'dependency_to' => '1.7.9',
            'update_type' => $type,
            'ecosystem' => 'npm',
            'ci_status' => $ci,
        ]);
    }
}
