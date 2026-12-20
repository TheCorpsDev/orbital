<?php

namespace App\Enums;

/**
 * Stato di un monitor di Uptime Kuma (metrica monitor_status: 0 giù, 1 su, 2 in attesa, 3 manutenzione).
 */
enum UptimeStatus: string
{
    case Down = 'down';
    case Up = 'up';
    case Pending = 'pending';
    case Maintenance = 'maintenance';

    /**
     * Stato dal valore della metrica monitor_status; un valore sconosciuto vale «in attesa».
     *
     * @param float $value Valore letto da /metrics.
     *
     * @return self
     */
    public static function fromMetric(float $value): self
    {
        return match ((int) $value) {
            0 => self::Down,
            1 => self::Up,
            3 => self::Maintenance,
            default => self::Pending,
        };
    }

    /**
     * Posizione negli elenchi: prima i servizi giù, poi quelli in attesa, in manutenzione e online.
     *
     * @return int
     */
    public function order(): int
    {
        return match ($this) {
            self::Down => 0,
            self::Pending => 1,
            self::Maintenance => 2,
            self::Up => 3,
        };
    }

    /**
     * Il controllo conta nel calcolo dell'uptime? In attesa e manutenzione restano fuori, come in Uptime Kuma.
     *
     * @return bool
     */
    public function countsForUptime(): bool
    {
        return $this === self::Up || $this === self::Down;
    }
}
