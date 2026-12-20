<?php

namespace App\Support\Projects;

use Closure;
use Illuminate\Http\UploadedFile;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;

/**
 * Un SVG è un documento che può eseguire codice: si accettano solo disegni senza script,
 * gestori di eventi, contenuti HTML incorporati o riferimenti esterni.
 */
final class SafeSvg implements ValidationRule
{
    /** Costrutti vietati (case insensitive). */
    private const array FORBIDDEN = [
        '/<\s*script\b/i',
        '/<\s*foreignObject\b/i',
        '/<\s*(iframe|embed|object|audio|video)\b/i',
        '/\son[a-z]+\s*=/i',
        '/javascript\s*:/i',
        '/<!ENTITY/i',
        '/(href|src)\s*=\s*["\']\s*(https?:|data:|\/\/)/i',
    ];

    /**
     * Esegue la validazione.
     *
     * @param string $attribute Nome del campo.
     * @param mixed $value File caricato.
     * @param Closure(string, ?string=): PotentiallyTranslatedString $fail Callback di errore.
     *
     * @return void
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! $value instanceof UploadedFile || strtolower($value->getClientOriginalExtension()) !== 'svg') {
            return;
        }

        $content = (string) file_get_contents($value->getRealPath());

        if (! str_contains($content, '<svg')) {
            $fail(trans('repositories.logo_svg_invalid'));

            return;
        }

        foreach (self::FORBIDDEN as $pattern) {
            if (preg_match($pattern, $content) === 1) {
                $fail(trans('repositories.logo_svg_unsafe'));

                return;
            }
        }
    }
}
