<?php

use App\Models\User;
use App\Models\Repository;
use Laravel\Sanctum\Sanctum;
use App\Support\Projects\Logos;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

/** PNG reale di 1×1 pixel (nel container manca GD per UploadedFile::fake()->image()). */
function logoPng(string $name = 'logo.png'): UploadedFile
{
    return UploadedFile::fake()->createWithContent($name, (string) base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='));
}

beforeEach(function () {
    Storage::fake(Logos::DISK);
    $this->withHeader('Accept-Language', 'it');
    $this->repo = Repository::factory()->followed()->create();
});

it('richiede l\'accesso per caricare un logo', function () {
    $this->postJson("/api/v1/projects/{$this->repo->project_id}/logo", ['logo' => logoPng()])->assertUnauthorized();
});

describe('con accesso', function () {
    beforeEach(fn () => Sanctum::actingAs(User::factory()->create()));

    it('carica il logo, lo sostituisce e lo toglie', function () {
        $url = $this->postJson("/api/v1/projects/{$this->repo->project_id}/logo", ['logo' => logoPng()])
            ->assertOk()
            ->assertJsonPath('message', 'Logo salvato.')
            ->json('data.logo_url');
        $first = $this->repo->project->fresh()->logo_path;
        expect($url)->toStartWith("/api/v1/projects/{$this->repo->project_id}/logo?");
        Storage::disk(Logos::DISK)->assertExists($first);

        $this->postJson("/api/v1/projects/{$this->repo->project_id}/logo", ['logo' => logoPng('nuovo.png')])->assertOk();
        Storage::disk(Logos::DISK)->assertMissing($first);

        $this->deleteJson("/api/v1/projects/{$this->repo->project_id}/logo")
            ->assertOk()
            ->assertJsonPath('data.logo_url', null);
        expect($this->repo->project->fresh()->logo_path)->toBeNull();
    });

    it('accetta un SVG semplice e lo serve senza poter eseguire script', function () {
        $svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#2346D6"/></svg>';
        $url = $this->postJson("/api/v1/projects/{$this->repo->project_id}/logo", ['logo' => UploadedFile::fake()->createWithContent('logo.svg', $svg)])
            ->assertOk()
            ->json('data.logo_url');

        $this->get($url)
            ->assertOk()
            ->assertHeader('Content-Type', 'image/svg+xml')
            ->assertHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    });

    it('rifiuta SVG con script, eventi o riferimenti esterni', function (string $svg) {
        $this->postJson("/api/v1/projects/{$this->repo->project_id}/logo", ['logo' => UploadedFile::fake()->createWithContent('logo.svg', $svg)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('logo');
    })->with([
        'script' => '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
        'evento' => '<svg xmlns="http://www.w3.org/2000/svg"><rect width="5" height="5" onload="alert(1)"/></svg>',
        'javascript' => '<svg xmlns="http://www.w3.org/2000/svg"><a href="javascript:alert(1)"><rect width="5" height="5"/></a></svg>',
        'html incorporato' => '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><div>x</div></foreignObject></svg>',
        'immagine esterna' => '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://evil.test/x.png"/></svg>',
    ]);

    it('rifiuta file che non sono immagini', function () {
        $this->postJson("/api/v1/projects/{$this->repo->project_id}/logo", ['logo' => UploadedFile::fake()->create('logo.pdf', 10, 'application/pdf')])
            ->assertUnprocessable()->assertJsonValidationErrors('logo');
    });

    it('espone il logo nelle schede dei progetti e nei task', function () {
        $this->postJson("/api/v1/projects/{$this->repo->project_id}/logo", ['logo' => logoPng()])->assertOk();

        $this->getJson('/api/v1/overview')->assertJsonPath('data.projects.0.logo_url', fn ($url) => is_string($url));
        $this->getJson("/api/v1/projects/{$this->repo->project_id}")->assertJsonPath('data.logo_url', fn ($url) => is_string($url));
    });
});

it('serve il logo solo con un link firmato', function () {
    Storage::disk(Logos::DISK)->put('repository-logos/1/logo.png', (string) base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='));
    $this->repo->project->update(['logo_path' => 'repository-logos/1/logo.png']);

    $this->get("/api/v1/projects/{$this->repo->project_id}/logo")->assertForbidden();
    $this->get((string) Logos::url($this->repo->project->fresh()))->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
});
