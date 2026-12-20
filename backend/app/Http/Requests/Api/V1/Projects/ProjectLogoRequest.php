<?php

namespace App\Http\Requests\Api\V1\Projects;

use App\Support\BusinessRules;
use App\Support\Projects\Logos;
use App\Support\Projects\SafeSvg;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del logo di un progetto: immagine fino a 2 MB; gli SVG solo senza script.
 */
class ProjectLogoRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'logo' => ['required', 'file', 'image:allow_svg', 'max:' . BusinessRules::LOGO_MAX_KB, 'extensions:' . implode(',', Logos::EXTENSIONS), new SafeSvg],
        ];
    }
}
