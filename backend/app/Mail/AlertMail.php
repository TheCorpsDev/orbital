<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use App\Support\BusinessRules;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/**
 * Email di avviso o di riepilogo di Orbital.
 */
class AlertMail extends Mailable
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $heading Oggetto e titolo.
     * @param list<array{title: string, url: string|null, meta?: string|null}> $items Voci elencate (meta: riga secondaria, es. progetto).
     * @param string|null $intro Frase sotto il titolo che spiega l'avviso.
     * @param string|null $eyebrow Etichetta sopra il titolo (tipo di avviso).
     * @param string|null $actionUrl Rotta del frontend del bottone principale.
     * @param string|null $actionLabel Testo del bottone principale.
     */
    public function __construct(
        public string $heading,
        public array $items,
        public ?string $intro = null,
        public ?string $eyebrow = null,
        public ?string $actionUrl = null,
        public ?string $actionLabel = null,
    ) {}

    /**
     * Busta dell'email.
     *
     * @return Envelope
     */
    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->heading);
    }

    /**
     * Contenuto dell'email: HTML e versione in testo semplice.
     *
     * @return Content
     */
    public function content(): Content
    {
        $shown = array_slice($this->items, 0, BusinessRules::EMAIL_MAX_ITEMS);

        return new Content(
            view: 'mail.alert',
            text: 'mail.alert-text',
            with: [
                'appUrl' => rtrim((string) config('app.frontend_url'), '/'),
                'shown' => $shown,
                'hidden' => count($this->items) - count($shown),
                'buttonLabel' => $this->actionLabel ?? trans('notifications.email.open'),
            ],
        );
    }
}
