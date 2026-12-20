<?php

namespace App\Http\Requests\Api\V1\Uptime;

use App\Support\BusinessRules;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validazione HTTP del collegamento con Uptime Kuma: indirizzo http(s), chiave facoltativa e intervallo tra quelli previsti.
 */
class SaveUptimeKumaRequest extends FormRequest
{
    /**
     * Regole di validazione.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'url' => ['required', 'string', 'max:' . BusinessRules::UPTIME_URL_MAX_LENGTH, 'url:http,https'],
            'api_key' => ['nullable', 'string', 'max:' . BusinessRules::UPTIME_KEY_MAX_LENGTH, 'regex:/^\S+$/'],
            'interval_minutes' => ['required', 'integer', Rule::in(BusinessRules::UPTIME_INTERVALS)],
        ];
    }

    /**
     * Messaggi personalizzati.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'url.url' => trans('uptime.url_format'),
            'api_key.regex' => trans('uptime.key_format'),
        ];
    }

    /**
     * Toglie spazi e a capo copiati per errore; una chiave vuota vale «tieni quella salvata».
     *
     * @return void
     */
    protected function prepareForValidation(): void
    {
        $key = trim((string) $this->input('api_key'));

        $this->merge([
            'url' => trim((string) $this->input('url')),
            'api_key' => $key === '' ? null : $key,
        ]);
    }
}
