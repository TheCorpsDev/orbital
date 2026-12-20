<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use App\Support\AI\Languages;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Impostazioni AI di un utente. La chiave Groq è cifrata con APP_KEY e non esce mai dal server.
 *
 * @property int $id
 * @property int $user_id
 * @property string|null $groq_api_key
 * @property string|null $groq_key_last4
 * @property CarbonImmutable|null $groq_key_verified_at
 * @property bool $voice_enabled
 * @property bool $voice_in_app
 * @property bool $voice_in_telegram
 * @property string $voice_language
 * @property-read User $user
 */
#[Fillable(['user_id', 'groq_api_key', 'groq_key_last4', 'groq_key_verified_at', 'voice_enabled', 'voice_in_app', 'voice_in_telegram', 'voice_language'])]
#[Hidden(['groq_api_key'])]
class AiSetting extends Model
{
    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'groq_api_key' => 'encrypted',
            'groq_key_verified_at' => 'datetime',
            'voice_enabled' => 'boolean',
            'voice_in_app' => 'boolean',
            'voice_in_telegram' => 'boolean',
        ];
    }

    /**
     * Impostazioni dell'utente, create con i valori predefiniti se mancano.
     *
     * @param int $userId Utente.
     *
     * @return self
     */
    public static function forUser(int $userId): self
    {
        return self::query()->firstOrCreate(['user_id' => $userId], [
            'voice_enabled' => true,
            'voice_in_app' => true,
            'voice_in_telegram' => true,
            'voice_language' => Languages::DEFAULT,
        ]);
    }

    /**
     * Utente a cui appartengono.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * C'è una chiave Groq salvata?
     *
     * @return bool
     */
    public function hasKey(): bool
    {
        return $this->groq_api_key !== null && $this->groq_api_key !== '';
    }
}
