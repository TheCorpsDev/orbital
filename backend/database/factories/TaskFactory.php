<?php

namespace Database\Factories;

use App\Models\Task;
use App\Enums\TaskType;
use App\Enums\TaskStatus;
use App\Models\Repository;
use App\Enums\TaskPriority;
use App\Models\BoardColumn;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Factory dei task.
 *
 * @extends Factory<Task>
 */
class TaskFactory extends Factory
{
    /**
     * Stato di default del modello.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_id' => fn () => Repository::factory()->followed()->create()->project_id,
            'title' => 'Aggiornare Tailwind a v4 a mano',
            'description' => null,
            'status' => TaskStatus::Todo,
            // Colonna generale con lo stesso significato dello stato.
            'board_column_id' => fn (array $attributes) => BoardColumn::query()->whereNull('project_id')->whereNull('area_id')
                ->where('category', $attributes['status'] instanceof TaskStatus ? $attributes['status']->value : $attributes['status'])->value('id'),
            'priority' => TaskPriority::Medium,
            'type' => TaskType::Fix,
            'position' => 0,
        ];
    }
}
