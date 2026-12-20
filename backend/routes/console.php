<?php

use App\Models\UptimeHeartbeat;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Rimuove i token Sanctum scaduti una volta al giorno.
Schedule::command('sanctum:prune-expired', ['--hours' => 24])->daily();

// Accoda la sincronizzazione dei repository il cui intervallo è scaduto.
Schedule::command('orbital:sync')->everyMinute()->withoutOverlapping();

// Avvisi raggruppati, promemoria dei task e riepilogo email.
Schedule::command('orbital:notify-ready')->everyThirtyMinutes()->withoutOverlapping();
Schedule::command('orbital:digest')->dailyAt('08:00');

// Stato dei servizi da Uptime Kuma (il comando rispetta l'intervallo scelto) e pulizia dei controlli oltre i 30 giorni.
Schedule::command('orbital:uptime')->everyMinute()->withoutOverlapping();
Schedule::command('model:prune', ['--model' => [UptimeHeartbeat::class]])->daily();
