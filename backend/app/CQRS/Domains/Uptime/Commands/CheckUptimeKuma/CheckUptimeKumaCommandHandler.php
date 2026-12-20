<?php

namespace App\CQRS\Domains\Uptime\Commands\CheckUptimeKuma;

use Throwable;
use App\Models\Project;
use App\Enums\UptimeStatus;
use Carbon\CarbonImmutable;
use App\Enums\RealtimeTopic;
use App\Models\UptimeMonitor;
use App\Enums\UptimeKumaError;
use App\Models\UptimeHeartbeat;
use App\Enums\NotificationEvent;
use App\Events\WorkspaceChanged;
use Illuminate\Support\Facades\DB;
use App\Models\UptimeKumaConnection;
use App\Data\Uptime\UptimeMetricData;
use App\Support\Notifications\Notifier;
use App\Support\Uptime\UptimeKumaClient;
use App\Exceptions\Uptime\UptimeKumaUnreachableException;
use App\Exceptions\Uptime\UptimeKumaUnauthorizedException;
use App\Exceptions\Uptime\UptimeKumaInvalidResponseException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Aggiorna i monitor dall'ultima lettura di Uptime Kuma.
 *
 * - Un monitor nuovo viene creato senza progetto; uno sparito viene eliminato se non è collegato,
 *   altrimenti resta (in pausa o eliminato in Uptime Kuma: il frontend lo segnala).
 * - Ogni lettura riuscita aggiunge un controllo per monitor: da lì Orbital calcola uptime e ultimi controlli.
 * - Quando un monitor collegato a un progetto va giù o torna su parte l'avviso «Servizio giù».
 */
class CheckUptimeKumaCommandHandler implements CommandHandlerInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param UptimeKumaClient $client Client di Uptime Kuma.
     * @param Notifier $notifier Avvisi.
     */
    public function __construct(
        private UptimeKumaClient $client,
        private Notifier $notifier,
    ) {}

    /**
     * Esegue il comando.
     *
     * @param CheckUptimeKumaCommand $command Lettura forzata o schedulata.
     *
     * @return UptimeKumaConnection
     */
    public function handle(CheckUptimeKumaCommand $command): UptimeKumaConnection
    {
        $connection = UptimeKumaConnection::current();

        if (! $connection->isConfigured() || (! $command->force && ! $connection->isDue())) {
            return $connection;
        }

        $now = CarbonImmutable::now();

        try {
            $metrics = $this->client->metrics((string) $connection->url, (string) $connection->api_key);
        } catch (UptimeKumaUnauthorizedException) {
            return $this->failed($connection, UptimeKumaError::Unauthorized, $now);
        } catch (UptimeKumaInvalidResponseException) {
            return $this->failed($connection, UptimeKumaError::InvalidResponse, $now);
        } catch (UptimeKumaUnreachableException) {
            return $this->failed($connection, UptimeKumaError::Unreachable, $now);
        }

        $hadError = $connection->error !== null;

        /** @var array{changed: bool, transitions: list<array{0: UptimeMonitor, 1: UptimeStatus}>} $result */
        $result = DB::transaction(function () use ($metrics, $now, $connection): array {
            $result = $this->store($metrics, $now);
            $connection->update(['checked_at' => $now, 'error' => null, 'error_at' => null]);

            return $result;
        });

        foreach ($result['transitions'] as [$monitor, $previous]) {
            $this->alert($monitor, $previous);
        }

        if ($result['changed'] || $hadError) {
            $this->broadcast();
        }

        return $connection;
    }

    /**
     * Aggiorna o crea i monitor letti, registra i controlli e toglie quelli spariti non collegati.
     *
     * @param list<UptimeMetricData> $metrics Monitor letti.
     * @param CarbonImmutable $now Ora della lettura.
     *
     * @return array{changed: bool, transitions: list<array{0: UptimeMonitor, 1: UptimeStatus}>}
     */
    private function store(array $metrics, CarbonImmutable $now): array
    {
        $existing = UptimeMonitor::query()->orderBy('id')->get();
        $changed = false;
        $transitions = [];
        $seen = [];
        $heartbeats = [];

        foreach ($metrics as $metric) {
            $monitor = $existing->first(fn (UptimeMonitor $m): bool => ! in_array($m->id, $seen, true) && $metric->kumaId !== null && $m->kuma_id === $metric->kumaId)
                ?? $existing->first(fn (UptimeMonitor $m): bool => ! in_array($m->id, $seen, true) && $m->name === $metric->name && $m->type === $metric->type)
                ?? $existing->first(fn (UptimeMonitor $m): bool => ! in_array($m->id, $seen, true) && $m->name === $metric->name);

            $attributes = [
                'kuma_id' => $metric->kumaId,
                'name' => $metric->name,
                'type' => $metric->type,
                'url' => $metric->url,
                'hostname' => $metric->hostname,
                'port' => $metric->port,
                'status' => $metric->status,
                'response_ms' => $metric->responseMs,
                'cert_days' => $metric->certDays,
                'seen_at' => $now,
            ];

            if ($monitor === null) {
                $monitor = UptimeMonitor::query()->create($attributes + ['status_changed_at' => $now]);
                $changed = true;
            } else {
                $previous = $monitor->status;
                $wasMissing = $monitor->seen_at === null;

                if ($previous !== $metric->status) {
                    $attributes['status_changed_at'] = $now;
                    $transitions[] = [$monitor, $previous];
                    $changed = true;
                }

                $monitor->fill($attributes);
                $changed = $changed || $wasMissing || $monitor->isDirty(['name', 'url', 'hostname', 'type']);
                $monitor->save();
            }

            $seen[] = $monitor->id;
            $heartbeats[] = [
                'uptime_monitor_id' => $monitor->id,
                'status' => $metric->status->value,
                'response_ms' => $metric->responseMs,
                'checked_at' => $now,
            ];
        }

        if ($heartbeats !== []) {
            UptimeHeartbeat::query()->insert($heartbeats);
        }

        $gone = UptimeMonitor::query()->whereNotIn('id', $seen);
        $removed = (clone $gone)->whereNull('project_id')->delete();
        $hidden = (clone $gone)->whereNotNull('seen_at')->update(['seen_at' => null]);

        return ['changed' => $changed || $removed > 0 || $hidden > 0, 'transitions' => $transitions];
    }

    /**
     * Segna la lettura non riuscita; i monitor restano com'erano e la prossima lettura riprova subito.
     *
     * @param UptimeKumaConnection $connection Collegamento.
     * @param UptimeKumaError $error Motivo.
     * @param CarbonImmutable $now Ora del tentativo.
     *
     * @return UptimeKumaConnection
     */
    private function failed(UptimeKumaConnection $connection, UptimeKumaError $error, CarbonImmutable $now): UptimeKumaConnection
    {
        $isNew = $connection->error !== $error;

        $connection->update(['error' => $error, 'error_at' => $isNew ? $now : ($connection->error_at ?? $now)]);

        if ($isNew) {
            $this->broadcast();
        }

        return $connection;
    }

    /**
     * Avviso «Servizio giù» (o «di nuovo online») per un monitor collegato a un progetto visibile.
     *
     * @param UptimeMonitor $monitor Monitor aggiornato.
     * @param UptimeStatus $previous Stato precedente.
     *
     * @return void
     */
    private function alert(UptimeMonitor $monitor, UptimeStatus $previous): void
    {
        $down = $monitor->status === UptimeStatus::Down;
        $recovered = $previous === UptimeStatus::Down && $monitor->status === UptimeStatus::Up;

        if ((! $down && ! $recovered) || $monitor->project_id === null) {
            return;
        }

        $project = Project::query()->visible()->find($monitor->project_id);

        if ($project === null) {
            return;
        }

        try {
            $this->notifier->notify(
                NotificationEvent::ServiceDown,
                trans($down ? 'uptime.alerts.down' : 'uptime.alerts.recovered', ['name' => $monitor->name]),
                $project->repositories()->first(),
                '/progetti/' . $project->id,
            );
        } catch (Throwable $e) {
            // Un canale che non risponde non deve fermare la lettura dei monitor.
            report($e);
        }
    }

    /**
     * Dice al frontend di ricaricare lo stato dei servizi.
     *
     * @return void
     */
    private function broadcast(): void
    {
        try {
            event(new WorkspaceChanged([RealtimeTopic::Uptime]));
        } catch (Throwable $e) {
            report($e);
        }
    }
}
