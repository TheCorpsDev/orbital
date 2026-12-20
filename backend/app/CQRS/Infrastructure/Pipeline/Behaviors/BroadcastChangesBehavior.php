<?php

namespace App\CQRS\Infrastructure\Pipeline\Behaviors;

use Closure;
use Throwable;
use ReflectionClass;
use App\Enums\RealtimeTopic;
use App\Events\WorkspaceChanged;
use Illuminate\Support\Facades\DB;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Pipeline\PipelineBehaviorInterface;

/**
 * Avvisa i dispositivi collegati quando un Command marcato #[BroadcastsChanges] va a buon fine.
 *
 * Sta prima del TransactionBehavior: l'evento parte solo dopo il commit (se il comando è annidato
 * in un'altra transazione, al commit di quella esterna) e mai se il comando fallisce. Un errore di
 * Reverb viene solo segnalato: non deve mai far fallire l'operazione già salvata.
 */
class BroadcastChangesBehavior implements PipelineBehaviorInterface
{
    /**
     * Esegue il comando e, se riesce, programma l'avviso in tempo reale.
     *
     * @param object $command Il command che transita nella pipeline.
     * @param Closure $next Il behavior successivo nella catena.
     *
     * @return mixed
     */
    public function handle(object $command, Closure $next): mixed
    {
        $result = $next($command);
        $topics = $this->topics($command);

        if ($topics !== []) {
            DB::afterCommit(fn () => $this->broadcast($topics));
        }

        return $result;
    }

    /**
     * Argomenti dichiarati dall'attributo #[BroadcastsChanges] del comando.
     *
     * @param object $command Comando eseguito.
     *
     * @return list<RealtimeTopic>
     */
    private function topics(object $command): array
    {
        $attribute = new ReflectionClass($command)->getAttributes(BroadcastsChanges::class)[0] ?? null;

        return $attribute?->newInstance()->topics ?? [];
    }

    /**
     * Trasmette l'evento escludendo il dispositivo che ha fatto la modifica.
     *
     * @param list<RealtimeTopic> $topics Argomenti modificati.
     *
     * @return void
     */
    private function broadcast(array $topics): void
    {
        try {
            $event = new WorkspaceChanged($topics);
            $event->dontBroadcastToCurrentUser();

            event($event);
        } catch (Throwable $e) {
            report($e);
        }
    }
}
