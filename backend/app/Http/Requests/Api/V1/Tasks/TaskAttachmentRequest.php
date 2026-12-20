<?php

namespace App\Http\Requests\Api\V1\Tasks;

use App\Support\BusinessRules;
use App\Support\Tasks\Attachments;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP di un allegato: tipo ammesso e dimensione massima.
 */
class TaskAttachmentRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'max:' . BusinessRules::ATTACHMENT_MAX_KB, 'extensions:' . implode(',', Attachments::EXTENSIONS)],
        ];
    }
}
