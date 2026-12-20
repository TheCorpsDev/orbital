<?php

namespace App\Http\Requests\Api\V1\Notifications;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP dell'iscrizione push inviata dal browser.
 */
class PushSubscriptionRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $creating = $this->isMethod('post');

        return [
            'endpoint' => ['required', 'url', 'max:2048'],
            'keys.p256dh' => [$creating ? 'required' : 'sometimes', 'string', 'max:255'],
            'keys.auth' => [$creating ? 'required' : 'sometimes', 'string', 'max:255'],
            'device' => ['sometimes', 'nullable', 'string', 'max:100'],
        ];
    }
}
