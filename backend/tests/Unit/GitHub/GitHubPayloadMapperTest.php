<?php

use App\Models\Issue;
use App\Support\GitHub\GitHubPayloadMapper;

it('taglia i testi più lunghi della colonna senza spezzare i caratteri', function () {
    // GitHub accetta 65.536 caratteri: con accenti o emoji sono più dei 65.535 byte di una colonna TEXT.
    $body = str_repeat('è', 65536);
    $issue = GitHubPayloadMapper::issue(['id' => 1, 'number' => 1, 'title' => 'x', 'body' => $body, 'html_url' => 'x']);
    $pr = GitHubPayloadMapper::pullRequest(['id' => 1, 'number' => 1, 'title' => 'x', 'body' => $body, 'html_url' => 'x']);

    expect(strlen($issue['body']))->toBeLessThanOrEqual(65535)
        ->and(mb_check_encoding($issue['body'], 'UTF-8'))->toBeTrue()
        ->and(strlen($pr['body']))->toBeLessThanOrEqual(65535)
        ->and(GitHubPayloadMapper::issue(['id' => 1, 'number' => 1, 'title' => 'x', 'html_url' => 'x'])['body'])->toBeNull();
});

it('conserva l\'istante delle date di GitHub quando il modello le salva e le rilegge', function (string $timezone) {
    $default = date_default_timezone_get();
    config(['app.timezone' => $timezone]);
    date_default_timezone_set($timezone);

    try {
        // GitHub risponde in UTC: il modello scrive l'ora senza fuso e la rilegge in quello dell'applicazione.
        $attributes = GitHubPayloadMapper::issue(['id' => 1, 'number' => 1, 'title' => 'x', 'html_url' => 'x', 'updated_at' => '2026-11-03T11:00:00Z']);
        $issue = (new Issue)->setRawAttributes((new Issue)->forceFill($attributes)->getAttributes());

        expect($issue->github_updated_at->utc()->toIso8601ZuluString())->toBe('2026-11-03T11:00:00Z');
    } finally {
        date_default_timezone_set($default);
    }
})->with(['Europe/Rome', 'UTC', 'America/New_York']);
