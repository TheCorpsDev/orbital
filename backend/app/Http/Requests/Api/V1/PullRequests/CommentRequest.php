<?php

namespace App\Http\Requests\Api\V1\PullRequests;

use App\Support\BusinessRules;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP di un commento.
 */
class CommentRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return ['body' => ['required', 'string', 'max:' . BusinessRules::COMMENT_MAX_LENGTH]];
    }
}
