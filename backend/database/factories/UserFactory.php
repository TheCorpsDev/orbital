<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Hash;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Factory degli utenti: per default un account GitHub già passato dal primo avvio.
 *
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /** Password di test condivisa, calcolata una sola volta. */
    protected static ?string $password;

    /**
     * Stato di default del modello.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'github_id' => fake()->unique()->numberBetween(1000, 9_999_999),
            'github_login' => fake()->unique()->userName(),
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'avatar_url' => null,
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
            'onboarded_at' => now(),
        ];
    }

    /**
     * Utente che non ha ancora completato il primo avvio.
     *
     * @return static
     */
    public function notOnboarded(): static
    {
        return $this->state(fn (array $attributes) => ['onboarded_at' => null]);
    }
}
