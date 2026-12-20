<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Chiave di un agente per il server MCP: nome, ultime quattro cifre e permesso di gestire i task.
 *
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string $token_hash
 * @property string $last_four
 * @property bool $can_manage_tasks
 * @property CarbonImmutable|null $last_used_at
 * @property CarbonImmutable $created_at
 * @property CarbonImmutable $updated_at
 * @property-read User $user
 */
#[Fillable(['user_id', 'name', 'token_hash', 'last_four', 'can_manage_tasks', 'last_used_at'])]
class AgentToken extends Model
{
    /** L'impronta della chiave non esce mai nelle risposte. */
    protected $hidden = ['token_hash'];

    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'can_manage_tasks' => 'boolean',
            'last_used_at' => 'immutable_datetime',
        ];
    }

    /**
     * Utente a cui appartiene la chiave.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
