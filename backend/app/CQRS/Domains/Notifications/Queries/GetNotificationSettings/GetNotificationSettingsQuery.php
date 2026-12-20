<?php

namespace App\CQRS\Domains\Notifications\Queries\GetNotificationSettings;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query di Impostazioni › Notifiche: canali, matrice, ore di silenzio e riepilogo.
 */
#[DoNotLog]
#[QueryHandler(GetNotificationSettingsQueryHandler::class)]
readonly class GetNotificationSettingsQuery implements QueryInterface {}
