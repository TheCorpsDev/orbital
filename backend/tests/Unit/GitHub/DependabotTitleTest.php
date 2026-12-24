<?php

use App\Enums\UpdateType;
use App\Support\GitHub\DependabotTitle;

it('riconosce pacchetto, versioni, tipo ed ecosistema', function (string $title, string $ref, string $name, string $from, string $to, UpdateType $type, string $eco) {
    $parsed = DependabotTitle::parse($title, $ref);

    expect($parsed['dependency_name'])->toBe($name)
        ->and($parsed['dependency_from'])->toBe($from)
        ->and($parsed['dependency_to'])->toBe($to)
        ->and($parsed['update_type'])->toBe($type)
        ->and($parsed['ecosystem'])->toBe($eco);
})->with([
    ['Bump axios from 1.7.7 to 1.7.9', 'dependabot/npm_and_yarn/axios-1.7.9', 'axios', '1.7.7', '1.7.9', UpdateType::Patch, 'npm'],
    ['build(deps): bump laravel/framework from 11.31 to 11.34', 'dependabot/composer/laravel/framework-11.34', 'laravel/framework', '11.31', '11.34', UpdateType::Minor, 'composer'],
    ['chore(deps-dev): Bump tailwindcss from 3.4.14 to 4.0.0', 'dependabot/npm_and_yarn/tailwindcss-4.0.0', 'tailwindcss', '3.4.14', '4.0.0', UpdateType::Major, 'npm'],
    ['Bump actions/checkout from v3 to v4', 'dependabot/github_actions/actions/checkout-4', 'actions/checkout', 'v3', 'v4', UpdateType::Major, 'actions'],
]);

it('gestisce gli aggiornamenti di gruppo', function () {
    $parsed = DependabotTitle::parse('Bump the npm group with 3 updates', 'dependabot/npm_and_yarn/npm-abc');

    expect($parsed['dependency_name'])->toBe('npm')
        ->and($parsed['update_type'])->toBe(UpdateType::Minor)
        ->and($parsed['dependency_from'])->toBeNull();
});

it('legge le versioni dal corpo quando il titolo elenca più pacchetti', function () {
    $body = "Bumps [react-router](https://example.com) to 7.18.7 and updates ancestor dependency [react-router-dom](https://example.com).\n\nUpdates `react-router` from 7.18.2 to 7.18.7\n<details>…</details>\nUpdates `react-router-dom` from 7.18.2 to 7.18.7";
    $parsed = DependabotTitle::parse('build(deps): Bump react-router and react-router-dom', 'dependabot/npm_and_yarn/multi-edc94a0820', $body);

    expect($parsed['dependency_name'])->toBe('react-router')
        ->and($parsed['dependency_from'])->toBe('7.18.2')
        ->and($parsed['dependency_to'])->toBe('7.18.7')
        ->and($parsed['update_type'])->toBe(UpdateType::Patch)
        ->and($parsed['ecosystem'])->toBe('npm');
});

it('senza corpo il titolo con più pacchetti resta senza versioni', function () {
    $parsed = DependabotTitle::parse('Bump react-router and react-router-dom', 'dependabot/npm_and_yarn/multi-abc');

    expect($parsed['dependency_name'])->toBeNull()
        ->and($parsed['dependency_from'])->toBeNull();
});

it('non riconosce un branch che non è di Dependabot', function () {
    expect(DependabotTitle::ecosystem('feature/login'))->toBeNull();
});

it('un gruppo vale quanto il suo aggiornamento più grande', function (string $body, UpdateType $type) {
    $parsed = DependabotTitle::parse('Bump the npm group with 2 updates', 'dependabot/npm_and_yarn/npm-abc', $body);

    expect($parsed['dependency_name'])->toBe('npm')
        ->and($parsed['update_type'])->toBe($type);
})->with([
    'con una major' => ["Updates `axios` from 1.7.7 to 1.7.9\n\nUpdates `react` from 18.3.1 to 19.0.0", UpdateType::Major],
    'solo minor' => ["Updates `axios` from 1.7.7 to 1.8.0\n\nUpdates `react` from 19.0.0 to 19.0.1", UpdateType::Minor],
    'solo patch' => ['Updates `axios` from 1.7.7 to 1.7.9', UpdateType::Patch],
]);

it('con più pacchetti nel titolo conta la major anche se non è la prima', function () {
    $parsed = DependabotTitle::parse('Bump axios and react', 'dependabot/npm_and_yarn/multi-abc', "Updates `axios` from 1.7.7 to 1.7.9\nUpdates `react` from 18.3.1 to 19.0.0");

    expect($parsed['dependency_name'])->toBe('axios')
        ->and($parsed['update_type'])->toBe(UpdateType::Major);
});
