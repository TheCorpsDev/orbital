<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use App\Enums\UptimeKumaError;
use App\Support\BusinessRules;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\Fillable;

/**
 * Collegamento con Uptime Kuma (uno solo per l'installazione). La chiave API è cifrata con APP_KEY e non esce mai dal server.
 *
 * @property int $id
 * @property string|null $url
 * @property string|null $api_key
 * @property string|null $key_last4
 * @property int $interval_minutes
 * @property CarbonImmutable|null $checked_at
 * @property UptimeKumaError|null $error
 * @property CarbonImmutable|null $error_at
 * @property CarbonImmutable $created_at
 * @property CarbonImmutable $updated_at
 */
#[Fillable(['url', 'api_key', 'key_last4', 'interval_minutes', 'checked_at', 'error', 'error_at'])]
#[Hidden(['api_key'])]
class UptimeKumaConnection extends Model
{
    /**
     * Cast degli attributi.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'api_key' => 'encrypted',
            'interval_minutes' => 'integer',
            'checked_at' => 'datetime',
            'error' => UptimeKumaError::class,
            'error_at' => 'datetime',
        ];
    }

    /**
     * Il collegamento, creato vuoto se manca.
     *
     * @return self
     */
    public static function current(): self
    {
        return self::query()->oldest('id')->first()
            ?? self::query()->create(['interval_minutes' => BusinessRules::DEFAULT_UPTIME_INTERVAL_MINUTES]);
    }

    /**
     * Indirizzo e chiave sono salvati?
     *
     * @return bool
     */
    public function isConfigured(): bool
    {
        return $this->url !== null && $this->url !== '' && $this->api_key !== null && $this->api_key !== '';
    }

    /**
     * È passato l'intervallo scelto dall'ultima lettura?
     *
     * @return bool
     */
    public function isDue(): bool
    {
        // Margine di qualche secondo: lo scheduler parte ogni minuto e non sempre allo stesso secondo.
        return $this->checked_at === null
            || $this->checked_at->addMinutes($this->interval_minutes)->subSeconds(BusinessRules::UPTIME_SCHEDULE_TOLERANCE_SECONDS)->isPast();
    }
}
