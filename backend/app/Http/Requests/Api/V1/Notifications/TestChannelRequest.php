<?php

namespace App\Http\Requests\Api\V1\Notifications;

use Illuminate\Validation\Rule;
use App\Enums\NotificationChannel;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP della notifica di prova.
 */
class TestChannelRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return ['channel' => ['required', Rule::enum(NotificationChannel::class)]];
    }
}
