<?php

namespace Database\Factories;

use App\Models\Repository;
use App\Models\WorkflowRun;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Factory delle esecuzioni dei workflow.
 *
 * @extends Factory<WorkflowRun>
 */
class WorkflowRunFactory extends Factory
{
    /**
     * Stato di default del modello.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'repository_id' => Repository::factory()->followed(),
            'github_id' => fake()->unique()->numberBetween(1, 999_999_999),
            'workflow_id' => 1,
            'workflow_name' => 'tests.yml',
            'workflow_path' => '.github/workflows/tests.yml',
            'run_number' => fake()->unique()->numberBetween(1, 99_999),
            'event' => 'push',
            'status' => WorkflowRun::STATUS_COMPLETED,
            'conclusion' => WorkflowRun::CONCLUSION_SUCCESS,
            'head_branch' => 'main',
            'head_sha' => fake()->sha1(),
            'display_title' => 'Merge #138 · fix orari corsi',
            'actor_login' => 'octocat',
            'html_url' => 'https://github.com/o/r/actions/runs/1',
            'run_started_at' => now()->subMinutes(20),
            'github_updated_at' => now()->subMinutes(18),
            'duration_seconds' => 134,
        ];
    }

    /**
     * Esecuzione fallita.
     *
     * @return static
     */
    public function failed(): static
    {
        return $this->state(fn () => ['conclusion' => 'failure']);
    }

    /**
     * Esecuzione in corso.
     *
     * @return static
     */
    public function running(): static
    {
        return $this->state(fn () => ['status' => 'in_progress', 'conclusion' => null, 'duration_seconds' => null]);
    }
}
