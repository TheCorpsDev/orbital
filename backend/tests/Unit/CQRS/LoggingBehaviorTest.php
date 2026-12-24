<?php

use Monolog\Handler\NullHandler;
use Illuminate\Support\Facades\Event;
use Illuminate\Database\QueryException;
use Illuminate\Log\Events\MessageLogged;
use Illuminate\Database\DeadlockException;
use App\CQRS\Infrastructure\Pipeline\Behaviors\LoggingBehavior;

/** Command finto da far passare nel LoggingBehavior. */
final class LoggingBehaviorStubCommand {}

/**
 * Fa fallire un'operazione con l'eccezione indicata e restituisce il contesto della riga di log.
 *
 * @param Throwable $error Eccezione sollevata dall'operazione.
 *
 * @return array<string, mixed>
 */
function loggedFailure(Throwable $error): array
{
    $context = [];

    Event::listen(MessageLogged::class, function (MessageLogged $event) use (&$context): void {
        $context = $event->context;
    });

    expect(fn () => (new LoggingBehavior)->handle(new LoggingBehaviorStubCommand, fn () => throw $error))
        ->toThrow($error::class, $error->getMessage());

    return $context;
}

beforeEach(function (): void {
    config([
        'logging.channels.cqrs-test' => ['driver' => 'monolog', 'handler' => NullHandler::class],
        'cqrs.logging.channel' => 'cqrs-test',
    ]);
});

it('registra gli errori del database senza i valori della query', function (): void {
    $context = loggedFailure(new QueryException(
        'mysql',
        'insert into users (email, password) values (?, ?)',
        ['mario@example.com', 'segreto'],
        new PDOException("Duplicate entry 'mario@example.com' for key 'users_email_unique'"),
    ));

    expect($context['error_class'])->toBe(QueryException::class)
        ->and($context['error_message'])->toBe('SQLSTATE[0] (Connection: mysql, SQL: insert into users (email, password) values (?, ?))');
});

it('toglie i valori anche quando un\'altra eccezione riporta il messaggio del database', function (): void {
    $query = new QueryException('mysql', 'update users set password = ?', ['segreto'], new PDOException('Deadlock found'));

    expect(loggedFailure(new DeadlockException($query->getMessage(), 0, $query))['error_message'])
        ->not->toContain('segreto')
        ->toContain('update users set password = ?');
});

it('lascia invariato il messaggio delle altre eccezioni', function (): void {
    expect(loggedFailure(new RuntimeException('Repository non trovato.'))['error_message'])->toBe('Repository non trovato.');
});

it('nasconde i valori delle query nei messaggi d\'errore di ogni connessione', function (): void {
    expect(config('database.connections'))->each(fn ($connection) => $connection->toHaveKey('mask_bindings_in_exception_messages', true));
});
