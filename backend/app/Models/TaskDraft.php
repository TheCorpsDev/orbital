<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use App\Enums\TaskDraftSource;
use App\Enums\TaskDraftStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Bozza di task dettata (per ora da Telegram), in attesa che l'utente la confermi.
 *
 * @property string $id
 * @property int $user_id
 * @property TaskDraftSource $source
 * @property TaskDraftStatus $status
 * @property string $transcript
 * @property array<string, mixed> $payload
 * @property int|null $task_id
 * @property string|null $telegram_chat_id
 * @property int|null $telegram_message_id
 * @property CarbonImmutable $expires_at
 * @property CarbonImmutable $created_at
 * @property-read User $user
 * @property-read Task|null $task
 */
#[Fillable(['user_id', 'source', 'status', 'transcript', 'payload', 'task_id', 'telegram_chat_id', 'telegram_message_id', 'expires_at'])]
class TaskDraft extends Model
{
    use HasUlids;

    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'source' => TaskDraftSource::class,
            'status' => TaskDraftStatus::class,
            'payload' => 'array',
            'expires_at' => 'datetime',
        ];
    }

    /**
     * Utente che l'ha dettata.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Task creato dalla bozza.
     *
     * @return BelongsTo<Task, $this>
     */
    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }

    /**
     * Si può ancora confermare?
     *
     * @return bool
     */
    public function isOpen(): bool
    {
        return $this->status === TaskDraftStatus::Pending && $this->expires_at->isFuture();
    }
}
