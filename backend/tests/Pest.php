<?php

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(TestCase::class, RefreshDatabase::class)->in('Feature');
uses(TestCase::class)->in('Unit');

/**
 * Configura una GitHub App di prova con una chiave RSA generata al volo (una per processo).
 *
 * @return void
 */
function configureGitHubApp(): void
{
    $keyPath = 'storage/framework/testing/github-app-' . getmypid() . '.pem';
    @mkdir(base_path('storage/framework/testing'), 0777, true);

    if (! file_exists(base_path($keyPath))) {
        $key = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
        openssl_pkey_export($key, $pem);
        file_put_contents(base_path($keyPath), $pem);
    }

    config([
        'github.app.id' => '12345',
        'github.app.slug' => 'orbital-test',
        'github.app.private_key_path' => $keyPath,
        'github.app.webhook_secret' => 'segreto-webhook',
        'github.allowed_logins' => ['octocat'],
    ]);
}
