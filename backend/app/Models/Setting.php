<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;

/**
 * Impostazione globale chiave → valore (JSON).
 *
 * @property int $id
 * @property string $key
 * @property mixed $value
 */
#[Fillable(['key', 'value'])]
class Setting extends Model
{
    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['value' => 'json'];
    }

    /**
     * Legge un'impostazione con valore di riserva.
     *
     * @param string $key Chiave.
     * @param mixed $default Valore se assente.
     *
     * @return mixed
     */
    public static function read(string $key, mixed $default = null): mixed
    {
        return static::query()->where('key', $key)->first()?->value ?? $default;
    }

    /**
     * Scrive un'impostazione.
     *
     * @param string $key Chiave.
     * @param mixed $value Valore serializzabile in JSON.
     *
     * @return void
     */
    public static function write(string $key, mixed $value): void
    {
        static::query()->updateOrCreate(['key' => $key], ['value' => $value]);
    }
}
