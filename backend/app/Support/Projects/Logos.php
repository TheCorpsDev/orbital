<?php

namespace App\Support\Projects;

use App\Models\Project;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\Storage;
use Illuminate\Contracts\Filesystem\Filesystem;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Archiviazione e link dei loghi dei progetti (PNG, JPG, WebP, GIF e SVG controllati).
 */
final class Logos
{
    /** Disco privato dei loghi. */
    public const string DISK = 'local';

    /** Cartella dei loghi: project-logos/{id} (i loghi caricati prima dei progetti restano in repository-logos). */
    public const string FOLDER = 'project-logos';

    /** Formati ammessi; gli SVG passano anche il controllo SafeSvg. */
    public const array EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'];

    /**
     * Disco dei loghi.
     *
     * @return Filesystem
     */
    public static function disk(): Filesystem
    {
        return Storage::disk(self::DISK);
    }

    /**
     * Cartella del logo di un progetto.
     *
     * @param int $projectId Progetto.
     *
     * @return string
     */
    public static function folder(int $projectId): string
    {
        return self::FOLDER . '/' . $projectId;
    }

    /**
     * Link firmato e relativo al logo; scade a fine giornata di domani, così resta uguale per tutto il giorno
     * e il browser lo tiene in cache. Null se il progetto non ha un logo.
     *
     * @param Project $project Progetto.
     *
     * @return string|null
     */
    public static function url(Project $project): ?string
    {
        if ($project->logo_path === null) {
            return null;
        }

        return URL::temporarySignedRoute(
            'projects.logo',
            now()->addDay()->endOfDay(),
            ['project' => $project->id, 'v' => substr(md5($project->logo_path), 0, 8)],
            absolute: false,
        );
    }

    /**
     * Risposta con l'immagine del logo.
     *
     * @param Project $project Progetto con logo.
     *
     * @return StreamedResponse
     */
    public static function response(Project $project): StreamedResponse
    {
        $headers = [
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, max-age=86400',
        ];

        // Anche se aperto direttamente, un SVG non può eseguire script né caricare risorse esterne.
        if (str_ends_with(strtolower((string) $project->logo_path), '.svg')) {
            $headers['Content-Type'] = 'image/svg+xml';
            $headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'; sandbox";
        }

        return self::disk()->response((string) $project->logo_path, null, $headers);
    }
}
