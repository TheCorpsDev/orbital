<?php

namespace App\Http\Requests\Api\V1\Notifications;

use Illuminate\Validation\Rule;
use App\Enums\NotificationEvent;
use Illuminate\Foundation\Http\FormRequest;
use App\Support\Notifications\NotificationSettings;

/**
 * Validazione HTTP delle preferenze di notifica.
 */
class UpdateNotificationSettingsRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'matrix' => ['sometimes', 'array'],
            'matrix.*' => ['array'],
            'matrix.*.telegram' => ['sometimes', 'boolean'],
            'matrix.*.push' => ['sometimes', 'boolean'],
            'matrix.*.email' => ['sometimes', 'boolean'],
            'quiet_enabled' => ['sometimes', 'boolean'],
            'quiet_from' => ['sometimes', 'date_format:H:i'],
            'quiet_to' => ['sometimes', 'date_format:H:i'],
            'digest' => ['sometimes', Rule::in(NotificationSettings::DIGESTS)],
        ];
    }

    /**
     * Solo gli eventi della matrice sono ammessi come chiavi.
     *
     * @return array<string, mixed>
     */
    public function changes(): array
    {
        $data = $this->validated();

        if (isset($data['matrix'])) {
            $data['matrix'] = array_intersect_key($data['matrix'], NotificationEvent::defaults());
            $data['matrix'] = array_map(fn (array $row) => array_map('boolval', $row), $data['matrix']);
        }

        foreach (['quiet_enabled'] as $key) {
            if (array_key_exists($key, $data)) {
                $data[$key] = (bool) $data[$key];
            }
        }

        return $data;
    }
}
