<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Voce della checklist di un task.
 *
 * @property int $id
 * @property int $task_id
 * @property string $text
 * @property bool $done
 * @property int $position
 */
#[Fillable(['task_id', 'text', 'done', 'position'])]
class TaskChecklistItem extends Model
{
    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['done' => 'boolean'];
    }

    /**
     * Task della voce.
     *
     * @return BelongsTo<Task, $this>
     */
    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }
}
