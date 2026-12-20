<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Laravel\Sanctum\HasApiTokens;
use Database\Factories\UserFactory;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;

/**
 * Utente di Orbital: l'unico account autorizzato, identificato dal suo login GitHub.
 *
 * @property int $id
 * @property int|null $github_id
 * @property string|null $github_login
 * @property string $name
 * @property string|null $email
 * @property string|null $avatar_url
 * @property string|null $password
 * @property CarbonImmutable|null $onboarded_at
 * @property string|null $two_factor_secret
 * @property CarbonImmutable|null $two_factor_confirmed_at
 */
#[Fillable(['github_id', 'github_login', 'name', 'email', 'avatar_url', 'password', 'onboarded_at', 'two_factor_secret', 'two_factor_confirmed_at'])]
#[Hidden(['password', 'remember_token', 'two_factor_secret'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'onboarded_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_secret' => 'encrypted',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    /**
     * Indica se l'utente ha completato il primo avvio.
     *
     * @return bool
     */
    public function isOnboarded(): bool
    {
        return $this->onboarded_at !== null;
    }

    /**
     * Indica se la verifica in due passaggi è attiva.
     *
     * @return bool
     */
    public function hasTwoFactor(): bool
    {
        return $this->two_factor_secret !== null && $this->two_factor_confirmed_at !== null;
    }

    /**
     * Chiavi degli agenti MCP dell'utente.
     *
     * @return HasMany<AgentToken, $this>
     */
    public function agentTokens(): HasMany
    {
        return $this->hasMany(AgentToken::class);
    }
}
