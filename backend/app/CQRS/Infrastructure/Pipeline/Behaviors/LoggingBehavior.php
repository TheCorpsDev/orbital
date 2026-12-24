<?php

namespace App\CQRS\Infrastructure\Pipeline\Behaviors;

use Closure;
use Throwable;
use ReflectionClass;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;
use Illuminate\Database\QueryException;
use App\CQRS\Contracts\Attributes\DoNotLog;
use App\CQRS\Contracts\Attributes\Sensitive;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Pipeline\PipelineBehaviorInterface;

/**
 * Registra ogni operazione CQRS come riga di log strutturata (JSON) sul canale configurato.
 *
 * Copre sia Command che Query. Il record contiene nome, tipo, utente, esito, durata in ms
 * e payload, con le property #[Sensitive] sostituite da [CENSORED]. Le operazioni marcate
 * #[DoNotLog] vengono saltate. Gli errori del database sono registrati senza i valori
 * delle query. I log finiscono nello stack di observability condiviso.
 * Nessuna eccezione di logging viene mai propagata.
 */
class LoggingBehavior implements PipelineBehaviorInterface
{
    private const CENSORED = '[CENSORED]';

    /**
     * Esegue l'operazione misurando la durata e registrando esito ed eventuale errore.
     *
     * @param object  $command Il command o la query che transita nella pipeline.
     * @param Closure $next    Il behavior successivo nella catena.
     *
     * @return mixed
     */
    public function handle(object $command, Closure $next): mixed
    {
        $reflection = new ReflectionClass($command);

        if ($reflection->getAttributes(DoNotLog::class) !== []) {
            return $next($command);
        }

        $start = microtime(true);

        try {
            $result = $next($command);
            $this->write($command, $reflection, $start, 'success');

            return $result;
        } catch (Throwable $e) {
            $this->write($command, $reflection, $start, 'failed', $e);

            throw $e;
        }
    }

    /**
     * Scrive la riga di log dell'operazione senza mai propagare errori.
     *
     * @param object          $command    Operazione eseguita.
     * @param ReflectionClass $reflection Reflection della classe dell'operazione.
     * @param float           $start      Timestamp di inizio in secondi.
     * @param string          $status     Esito dell'operazione (success|failed).
     * @param Throwable|null  $error      Eccezione sollevata, se presente.
     *
     * @return void
     */
    private function write(object $command, ReflectionClass $reflection, float $start, string $status, ?Throwable $error = null): void
    {
        try {
            $context = [
                'operation' => $reflection->getShortName(),
                'type' => $command instanceof QueryInterface ? 'query' : 'command',
                'user_id' => Auth::id(),
                'status' => $status,
                'duration_ms' => (int) round((microtime(true) - $start) * 1000),
                'payload' => $this->payload($command, $reflection),
            ];

            if ($error !== null) {
                $context['error_class'] = $error::class;
                $context['error_message'] = $this->errorMessage($error);
            }

            Log::channel(config('cqrs.logging.channel'))
                ->log(config('cqrs.logging.level', 'info'), '[CQRS] ' . $context['operation'], $context);
        } catch (Throwable) {
            // Il logging non deve mai interrompere l'operazione.
        }
    }

    /**
     * Restituisce il messaggio d'errore da registrare, senza i valori delle query.
     *
     * Il messaggio di una QueryException contiene l'SQL con i valori già inseriti, e la parte
     * scritta dal driver può ripeterli ("Duplicate entry 'mario@example.com'"). Altre eccezioni
     * possono riportarlo per intero, come la DeadlockException delle transazioni annidate.
     * Al suo posto restano il codice, la connessione e l'SQL con i segnaposto.
     *
     * @param Throwable $error Eccezione sollevata dall'operazione.
     *
     * @return string
     */
    private function errorMessage(Throwable $error): string
    {
        $message = $error->getMessage();

        for ($cause = $error; $cause !== null; $cause = $cause->getPrevious()) {
            if ($cause instanceof QueryException) {
                $message = str_replace($cause->getMessage(), sprintf(
                    'SQLSTATE[%s] (Connection: %s, SQL: %s)',
                    $cause->getCode(),
                    $cause->getConnectionName(),
                    $cause->getSql(),
                ), $message);
            }
        }

        return $message;
    }

    /**
     * Estrae le property pubbliche dell'operazione censurando quelle marcate #[Sensitive].
     *
     * @param object          $command    Operazione da serializzare.
     * @param ReflectionClass $reflection Reflection della classe dell'operazione.
     *
     * @return array<string, mixed>
     */
    private function payload(object $command, ReflectionClass $reflection): array
    {
        $payload = [];

        foreach ($reflection->getProperties() as $property) {
            if (! $property->isPublic() || ! $property->isInitialized($command)) {
                continue;
            }

            $payload[$property->getName()] = $property->getAttributes(Sensitive::class) !== []
                ? self::CENSORED
                : $property->getValue($command);
        }

        return $payload;
    }
}
