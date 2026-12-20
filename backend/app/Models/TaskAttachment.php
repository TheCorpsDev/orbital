<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use App\Support\Tasks\Attachments;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * File allegato a un task.
 *
 * @property int $id
 * @property int $task_id
 * @property string $name
 * @property string $path
 * @property string $mime
 * @property int $size
 * @property CarbonImmutable $created_at
 * @property CarbonImmutable $updated_at
 * @property-read Task $task
 */
#[Fillable(['task_id', 'name', 'path', 'mime', 'size'])]
class TaskAttachment extends Model
{
    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'size' => 'integer',
        ];
    }

    /**
     * Task a cui appartiene.
     *
     * @return BelongsTo<Task, $this>
     */
    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }

    /**
     * Il browser può mostrarlo direttamente (immagini e PDF)?
     *
     * @return bool
     */
    public function isPreviewable(): bool
    {
        return in_array($this->mime, Attachments::INLINE_MIMES, true);
    }

    /**
     * È un'immagine (anteprima in miniatura)?
     *
     * @return bool
     */
    public function isImage(): bool
    {
        return str_starts_with($this->mime, 'image/') && $this->isPreviewable();
    }
}
