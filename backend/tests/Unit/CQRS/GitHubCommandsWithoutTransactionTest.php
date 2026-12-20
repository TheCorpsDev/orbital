<?php

use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Command che chiamano GitHub: il loro handler usa un client di App\Support\GitHub
 * oppure richiama l'handler di un altro command che lo fa (es. la risincronizzazione dell'installazione).
 *
 * @return array<string, array{0: class-string}>
 */
function githubCommands(): array
{
    $sources = [];

    foreach (glob(app_path('CQRS/Domains/*/Commands/*/*CommandHandler.php')) ?: [] as $file) {
        $handler = 'App\\' . str_replace([app_path() . '/', '.php', '/'], ['', '', '\\'], $file);
        $sources[$handler] = (string) file_get_contents($file);
    }

    $callsGitHub = array_filter($sources, fn (string $source): bool => (bool) preg_match('/^use App\\\\Support\\\\GitHub\\\\GitHub\w+Client;$/m', $source));

    foreach ($sources as $handler => $source) {
        foreach (array_keys($callsGitHub) as $githubHandler) {
            if (str_contains($source, "use {$githubHandler};")) {
                $callsGitHub[$handler] = $source;
            }
        }
    }

    $commands = [];

    foreach (array_keys($callsGitHub) as $handler) {
        $command = substr($handler, 0, -strlen('Handler'));
        $commands[class_basename($command)] = [$command];
    }

    ksort($commands);

    return $commands;
}

it('trova tutti i command che chiamano GitHub', function () {
    expect(githubCommands())->toHaveCount(13);
});

it('non apre una transazione attorno alle chiamate a GitHub', function () {
    $missing = array_keys(array_filter(
        githubCommands(),
        fn (array $command): bool => new ReflectionClass($command[0])->getAttributes(WithoutTransaction::class) === [],
    ));

    expect($missing)->toBe([], 'Command senza #[WithoutTransaction]: ' . implode(', ', $missing));
});
