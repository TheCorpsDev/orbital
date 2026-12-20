<?php

use App\Models\User;
use App\Mail\AlertMail;
use App\Enums\UpdateType;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Events\PullRequestSynced;
use App\Models\InboxNotification;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use App\Support\Notifications\NotificationSettings;

beforeEach(function () {
    config(['app.frontend_url' => 'https://orbital.test']);
    Http::fake();
    Mail::fake();
    User::factory()->create(['email' => 'g@example.com']);
    $this->repo = Repository::factory()->followed()->create(['name' => 'whoami-cms']);
    NotificationSettings::update(['quiet_enabled' => false]);
});

it('spiega l\'avviso e porta in Orbital con un bottone', function () {
    $pr = PullRequest::factory()->for($this->repo)->dependabot(UpdateType::Major)->create();

    PullRequestSynced::dispatch($pr);

    Mail::assertSent(AlertMail::class, function (AlertMail $mail) use ($pr) {
        $mail->assertSeeInHtml('Aggiornamento major')
            ->assertSeeInHtml('leggi il changelog prima del merge')
            ->assertSeeInHtml('whoami-cms')
            ->assertSeeInHtml('https://orbital.test/pull-request/' . $pr->id)
            ->assertSeeInHtml('Apri in Orbital')
            ->assertSeeInHtml('https://orbital.test/impostazioni/notifiche')
            ->assertSeeInText('Major da valutare: axios 1.7.7 → 1.7.9');

        return true;
    });
});

it('elenca ogni PR pronta al merge con progetto e versioni', function () {
    $other = Repository::factory()->followed()->create(['name' => 'hubshop']);
    PullRequest::factory()->for($this->repo)->dependabot()->create();
    PullRequest::factory()->for($other)->dependabot(UpdateType::Minor)->create(['dependency_name' => 'vite', 'dependency_from' => '6.1.0', 'dependency_to' => '6.2.0']);

    $this->artisan('orbital:notify-ready')->assertSuccessful();

    Mail::assertSent(AlertMail::class, function (AlertMail $mail) {
        expect($mail->items)->toHaveCount(2);
        $mail->assertSeeInHtml('2 PR pronte al merge')
            ->assertSeeInHtml('Pronte al merge')
            ->assertSeeInHtml('axios 1.7.7 → 1.7.9')
            ->assertSeeInHtml('vite 6.1.0 → 6.2.0')
            ->assertSeeInHtml('hubshop · minor')
            ->assertSeeInHtml('https://orbital.test/dependabot');

        return true;
    });
});

it('nel riepilogo conta gli avvisi e mostra il progetto di ciascuno', function () {
    NotificationSettings::update(['digest' => 'daily']);
    InboxNotification::query()->create(['type' => 'ci', 'event' => 'ci_failed_main', 'title' => 'tests.yml fallita su main', 'repository_id' => $this->repo->id, 'url' => '/actions/1', 'channels' => []]);
    InboxNotification::query()->create(['type' => 'issue', 'event' => 'new_issue', 'title' => 'Nuova issue #4: login', 'repository_id' => $this->repo->id, 'url' => '/issue', 'channels' => []]);

    $this->artisan('orbital:digest')->assertSuccessful();

    Mail::assertSent(AlertMail::class, function (AlertMail $mail) {
        $mail->assertSeeInHtml('ci sono stati 2 avvisi')
            ->assertSeeInHtml('tests.yml fallita su main')
            ->assertSeeInHtml('whoami-cms')
            ->assertSeeInHtml('Apri le notifiche');

        return true;
    });
});

it('nel riepilogo vuoto dice che è tutto in ordine', function () {
    NotificationSettings::update(['digest' => 'daily']);

    $this->artisan('orbital:digest')->assertSuccessful();

    Mail::assertSent(AlertMail::class, function (AlertMail $mail) {
        $mail->assertSeeInHtml('non è successo nulla')->assertSeeInHtml('Niente di nuovo: tutto in ordine.');

        return true;
    });
});

it('oltre il limite riassume le voci rimaste', function () {
    $items = array_map(fn (int $i) => ['title' => 'Voce ' . $i, 'url' => null], range(1, 23));

    $mail = new AlertMail('Prova', $items);

    $mail->assertSeeInHtml('Voce 20')->assertDontSeeInHtml('Voce 21')->assertSeeInHtml('e altre 3 voci');
});
