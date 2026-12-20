<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use App\Enums\TaskActivityType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

/**
 * Voce della cronologia di un task; il testo si compone in lingua al momento della lettura.
 *
 * @property int $id
 * @property int $task_id
 * @property TaskActivityType $type
 * @property array<string, mixed>|null $data
 * @property CarbonImmutable|null $created_at
 */
#[Fillable(['task_id', 'type', 'data', 'created_at'])]
class TaskActivity extends Model
{
    /** Solo created_at: le attività non si modificano. */
    public const null UPDATED_AT = null;

    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => TaskActivityType::class,
            'data' => 'array',
        ];
    }

    /**
     * Testo localizzato dell'attività.
     *
     * @return string
     */
    public function text(): string
    {
        $data = $this->data ?? [];
        $key = $data['key'] ?? $this->type->value;

        return trim((string) preg_replace('/\s+/', ' ', trans('tasks.activity.' . $key, $data)));
    }
}
