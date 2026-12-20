<?php

namespace Database\Factories;

use App\Enums\TaskStatus;
use App\Models\BoardColumn;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Factory delle colonne della board.
 *
 * @extends Factory<BoardColumn>
 */
class BoardColumnFactory extends Factory
{
    /**
     * Stato di default del modello.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_id' => null,
            'name' => 'QA',
            'category' => TaskStatus::Review,
            'position' => 10,
        ];
    }
}
