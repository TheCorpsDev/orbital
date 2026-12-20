<?php

namespace Database\Factories;

use App\Models\Group;
use App\Enums\GroupColor;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Factory degli insiemi di progetti.
 *
 * @extends Factory<Group>
 */
class GroupFactory extends Factory
{
    /**
     * Stato di default del modello.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->unique()->words(2, true),
            'color' => fake()->randomElement(GroupColor::cases()),
            'position' => 0,
        ];
    }
}
