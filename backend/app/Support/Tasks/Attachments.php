<?php

namespace App\Support\Tasks;

use App\Models\Task;
use App\Models\TaskAttachment;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\Storage;
use Illuminate\Contracts\Filesystem\Filesystem;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Regole e archiviazione degli allegati dei task.
 */
final class Attachments
{
    /** Disco privato dove vivono i file (storage/app/private). */
    public const string DISK = 'local';

    /** Cartella dei file di un task: task-attachments/{id}. */
    public const string FOLDER = 'task-attachments';

    /** Estensioni ammesse: foto, PDF, documenti, fogli, testo e archivi. */
    public const array EXTENSIONS = [
        'jpg', 'jpeg', 'png', 'gif', 'webp', 'heic',
        'pdf', 'txt', 'md', 'csv', 'json', 'log',
        'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp',
        'zip',
    ];

    /** Tipi che il browser apre direttamente; tutto il resto si scarica. */
    public const array INLINE_MIMES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];

    /** Minuti di validità dei link firmati per vedere o scaricare un allegato. */
    public const int LINK_TTL_MINUTES = 120;

    /**
     * Disco degli allegati.
     *
     * @return Filesystem
     */
    public static function disk(): Filesystem
    {
        return Storage::disk(self::DISK);
    }

    /**
     * Cartella dei file di un task.
     *
     * @param int $taskId Task.
     *
     * @return string
     */
    public static function folder(int $taskId): string
    {
        return self::FOLDER . '/' . $taskId;
    }

    /**
     * Elimina tutti i file di un task.
     *
     * @param Task $task Task.
     *
     * @return void
     */
    public static function purge(Task $task): void
    {
        self::disk()->deleteDirectory(self::folder($task->id));
    }

    /**
     * Risposta con il file: immagini e PDF si aprono nel browser, il resto si scarica sempre.
     *
     * @param TaskAttachment $attachment Allegato.
     *
     * @return StreamedResponse
     */
    public static function response(TaskAttachment $attachment): StreamedResponse
    {
        $inline = $attachment->isPreviewable();

        return self::disk()->response($attachment->path, $attachment->name, [
            'Content-Type' => $inline ? $attachment->mime : 'application/octet-stream',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, max-age=3600',
        ], $inline ? 'inline' : 'attachment');
    }

    /**
     * Link firmato e relativo per vedere o scaricare un allegato senza token (anteprime <img>, nuova scheda).
     *
     * @param TaskAttachment $attachment Allegato.
     *
     * @return string
     */
    public static function url(TaskAttachment $attachment): string
    {
        return URL::temporarySignedRoute(
            'tasks.attachments.show',
            now()->addMinutes(self::LINK_TTL_MINUTES),
            ['task' => $attachment->task_id, 'attachment' => $attachment->id],
            absolute: false,
        );
    }
}
