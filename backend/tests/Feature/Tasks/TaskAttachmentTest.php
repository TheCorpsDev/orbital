<?php

use App\Models\Task;
use App\Models\User;
use App\Models\Repository;
use Laravel\Sanctum\Sanctum;
use App\Models\TaskAttachment;
use App\Support\BusinessRules;
use Illuminate\Http\UploadedFile;
use App\Support\Tasks\Attachments;
use Illuminate\Support\Facades\Storage;

/** Immagine PNG reale di 1×1 pixel (nel container manca GD per UploadedFile::fake()->image()). */
function fakePng(string $name = 'foto.png'): UploadedFile
{
    return UploadedFile::fake()->createWithContent($name, (string) base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='));
}

beforeEach(function () {
    Storage::fake(Attachments::DISK);
    $this->withHeader('Accept-Language', 'it');
    $this->task = Task::factory()->for(Repository::factory()->followed()->create()->project)->create();
});

it('richiede l\'accesso per allegare un file', function () {
    $this->postJson("/api/v1/tasks/{$this->task->id}/attachments", ['file' => fakePng()])->assertUnauthorized();
});

describe('con accesso', function () {
    beforeEach(fn () => Sanctum::actingAs(User::factory()->create()));

    it('allega una foto e un PDF e li restituisce con link firmati', function () {
        $this->postJson("/api/v1/tasks/{$this->task->id}/attachments", ['file' => fakePng('schermata.png')])
            ->assertCreated()
            ->assertJsonPath('message', 'File allegato.')
            ->assertJsonPath('data.attachments.0.name', 'schermata.png')
            ->assertJsonPath('data.attachments.0.is_image', true);

        $response = $this->postJson("/api/v1/tasks/{$this->task->id}/attachments", ['file' => UploadedFile::fake()->create('specifiche.pdf', 120, 'application/pdf')])
            ->assertCreated()
            ->assertJsonCount(2, 'data.attachments')
            ->assertJsonPath('data.attachments.1.is_image', false);

        $file = TaskAttachment::query()->where('name', 'specifiche.pdf')->firstOrFail();
        Storage::disk(Attachments::DISK)->assertExists($file->path);
        expect($file->path)->toStartWith('task-attachments/' . $this->task->id . '/');

        $this->get($response->json('data.attachments.1.url'))->assertOk();
    });

    it('rifiuta tipi non ammessi e file troppo grandi', function () {
        $this->postJson("/api/v1/tasks/{$this->task->id}/attachments", ['file' => UploadedFile::fake()->create('pagina.html', 1, 'text/html')])
            ->assertUnprocessable()->assertJsonValidationErrors('file');
        $this->postJson("/api/v1/tasks/{$this->task->id}/attachments", ['file' => UploadedFile::fake()->create('video.pdf', BusinessRules::ATTACHMENT_MAX_KB + 1, 'application/pdf')])
            ->assertUnprocessable()->assertJsonValidationErrors('file');
        $this->postJson("/api/v1/tasks/{$this->task->id}/attachments", [])->assertUnprocessable()->assertJsonValidationErrors('file');
    });

    it('limita il numero di allegati per task', function () {
        for ($i = 0; $i < BusinessRules::TASK_ATTACHMENTS_MAX; $i++) {
            $this->task->attachments()->create(['name' => "f{$i}.txt", 'path' => "task-attachments/{$this->task->id}/f{$i}.txt", 'mime' => 'text/plain', 'size' => 1]);
        }

        $this->postJson("/api/v1/tasks/{$this->task->id}/attachments", ['file' => UploadedFile::fake()->create('nota.txt', 1, 'text/plain')])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('file');
    });

    it('toglie un allegato e il suo file', function () {
        $this->postJson("/api/v1/tasks/{$this->task->id}/attachments", ['file' => fakePng()])->assertCreated();
        $file = TaskAttachment::firstOrFail();

        $this->deleteJson("/api/v1/tasks/{$this->task->id}/attachments/{$file->id}")
            ->assertOk()
            ->assertJsonCount(0, 'data.attachments');

        Storage::disk(Attachments::DISK)->assertMissing($file->path);
    });

    it('non toglie l\'allegato di un altro task', function () {
        $other = Task::factory()->for($this->task->project)->create();
        $file = $other->attachments()->create(['name' => 'a.txt', 'path' => 'x/a.txt', 'mime' => 'text/plain', 'size' => 1]);

        $this->deleteJson("/api/v1/tasks/{$this->task->id}/attachments/{$file->id}")->assertNotFound();
    });

    it('elimina i file quando si elimina il task', function () {
        $this->postJson("/api/v1/tasks/{$this->task->id}/attachments", ['file' => fakePng()])->assertCreated();
        $path = TaskAttachment::firstOrFail()->path;

        $this->deleteJson("/api/v1/tasks/{$this->task->id}")->assertOk();

        Storage::disk(Attachments::DISK)->assertMissing($path);
        expect(TaskAttachment::count())->toBe(0);
    });
});

it('serve il file solo con un link firmato valido', function () {
    Storage::disk(Attachments::DISK)->put('task-attachments/1/nota.txt', 'ciao');
    $file = $this->task->attachments()->create(['name' => 'nota.txt', 'path' => 'task-attachments/1/nota.txt', 'mime' => 'text/plain', 'size' => 4]);

    $this->get("/api/v1/tasks/{$this->task->id}/attachments/{$file->id}")->assertForbidden();

    $this->get(Attachments::url($file))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertDownload('nota.txt');

    $expired = Attachments::url($file);
    $this->travel(Attachments::LINK_TTL_MINUTES + 1)->minutes();
    $this->get($expired)->assertForbidden();
});
