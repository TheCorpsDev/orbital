<?php

use App\Support\GitHub\DependabotBody;

it('accetta come badge di compatibilità solo indirizzi https', function (string $url, bool $accepted) {
    $parsed = DependabotBody::parse("![Dependabot compatibility score]({$url})");

    expect($parsed['compatibility_badge'])->toBe($accepted ? $url : null);
})->with([
    ['https://dependabot-badges.githubapp.com/badges/compatibility_score?x=1', true],
    ['http://esempio.test/pixel.png', false],
    ['javascript:alert(1)', false],
    ['data:image/svg+xml;base64,AAAA', false],
]);
