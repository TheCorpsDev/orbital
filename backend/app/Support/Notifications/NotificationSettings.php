<?php

namespace App\Support\Notifications;

use App\Models\Setting;
use Carbon\CarbonImmutable;
use App\Enums\NotificationEvent;

/**
 * Impostazioni delle notifiche salvate nella tabella settings, con i valori predefiniti del design.
 */
final class NotificationSettings
{
    /** Chiave in settings. */
    public const string KEY = 'notifications';

    /** Minuti di validità del codice di collegamento di Telegram. */
    public const int LINK_CODE_MINUTES = 15;

    /** Frequenze dell'email di riepilogo. */
    public const array DIGESTS = ['never', 'daily', 'weekly'];

    /**
     * Impostazioni correnti.
     *
     * @return array{matrix: array<string, array{telegram: bool, push: bool, email: bool}>, quiet_enabled: bool, quiet_from: string, quiet_to: string, digest: string, telegram_chat_id: string|null, telegram_link_code: string|null, telegram_link_expires_at: string|null, telegram_user_id: int|null, muted_until: string|null}
     */
    public static function get(): array
    {
        $saved = (array) Setting::read(self::KEY, []);

        return [
            'matrix' => array_intersect_key(array_replace_recursive(NotificationEvent::defaults(), (array) ($saved['matrix'] ?? [])), NotificationEvent::defaults()),
            'quiet_enabled' => (bool) ($saved['quiet_enabled'] ?? true),
            'quiet_from' => (string) ($saved['quiet_from'] ?? '22:00'),
            'quiet_to' => (string) ($saved['quiet_to'] ?? '08:00'),
            'digest' => (string) ($saved['digest'] ?? 'never'),
            'telegram_chat_id' => $saved['telegram_chat_id'] ?? null,
            'telegram_link_code' => $saved['telegram_link_code'] ?? null,
            'telegram_link_expires_at' => $saved['telegram_link_expires_at'] ?? null,
            // Utente che ha collegato la chat: il bot usa le sue impostazioni AI.
            'telegram_user_id' => isset($saved['telegram_user_id']) ? (int) $saved['telegram_user_id'] : null,
            'muted_until' => $saved['muted_until'] ?? null,
        ];
    }

    /**
     * Codice di collegamento di Telegram ancora valido (senza scadenza salvata resta valido).
     *
     * @return string|null
     */
    public static function activeLinkCode(): ?string
    {
        $settings = self::get();
        $expires = $settings['telegram_link_expires_at'];

        if ($settings['telegram_link_code'] === null || ($expires !== null && CarbonImmutable::now()->greaterThan(CarbonImmutable::parse($expires)))) {
            return null;
        }

        return $settings['telegram_link_code'];
    }

    /**
     * Unisce e salva le modifiche.
     *
     * @param array<string, mixed> $changes Chiavi da aggiornare.
     *
     * @return void
     */
    public static function update(array $changes): void
    {
        Setting::write(self::KEY, array_replace(self::get(), $changes));
    }

    /**
     * Siamo nelle ore di silenzio o in una silenziazione temporanea?
     *
     * @param CarbonImmutable|null $now Istante da valutare.
     *
     * @return bool
     */
    public static function isQuiet(?CarbonImmutable $now = null): bool
    {
        $now ??= CarbonImmutable::now();
        $settings = self::get();

        if ($settings['muted_until'] !== null && $now->lessThan(CarbonImmutable::parse($settings['muted_until']))) {
            return true;
        }

        if (! $settings['quiet_enabled']) {
            return false;
        }

        $time = $now->format('H:i');
        [$from, $to] = [$settings['quiet_from'], $settings['quiet_to']];

        return $from <= $to ? ($time >= $from && $time < $to) : ($time >= $from || $time < $to);
    }
}
