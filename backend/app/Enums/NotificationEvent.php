<?php

namespace App\Enums;

/**
 * Eventi che generano un avviso (righe della matrice in Impostazioni › Notifiche).
 */
enum NotificationEvent: string
{
    case CiFailedMain = 'ci_failed_main';
    case CiFailedPr = 'ci_failed_pr';
    case NewMajor = 'new_major';
    case PrsReady = 'prs_ready';
    case NewIssue = 'new_issue';
    case NewUpdate = 'new_update';
    case Merged = 'merged';
    case ServiceDown = 'service_down';

    /**
     * Tipo mostrato in Notifiche (icona e filtro): ci, dep, major, merge, issue, service.
     *
     * @return string
     */
    public function type(): string
    {
        return match ($this) {
            self::CiFailedMain, self::CiFailedPr => 'ci',
            self::NewMajor => 'major',
            self::PrsReady, self::NewUpdate => 'dep',
            self::Merged => 'merge',
            self::NewIssue => 'issue',
            self::ServiceDown => 'service',
        };
    }

    /**
     * Eventi configurabili nella matrice, con i canali predefiniti del design.
     *
     * @return array<string, array{telegram: bool, push: bool, email: bool}>
     */
    public static function defaults(): array
    {
        return [
            self::CiFailedMain->value => ['telegram' => true, 'push' => true, 'email' => false],
            self::CiFailedPr->value => ['telegram' => false, 'push' => true, 'email' => false],
            self::NewMajor->value => ['telegram' => true, 'push' => true, 'email' => true],
            self::PrsReady->value => ['telegram' => false, 'push' => true, 'email' => true],
            self::NewIssue->value => ['telegram' => false, 'push' => true, 'email' => true],
            self::ServiceDown->value => ['telegram' => true, 'push' => true, 'email' => false],
        ];
    }
}
