<?php

namespace App\Support\Agents;

use App\Models\User;
use App\Models\AgentToken;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;

/**
 * Chiavi degli agenti MCP: generazione, impronta e riconoscimento.
 * La chiave in chiaro esiste solo nella risposta di creazione; nel database resta l'impronta SHA-256.
 */
final class AgentTokens
{
    /** Prefisso riconoscibile delle chiavi (aiuta a trovarle se finiscono per errore in un file o in un log). */
    public const string PREFIX = 'orb_';

    /** Lunghezza della parte casuale. */
    public const int RANDOM_LENGTH = 40;

    /** Ogni quanti secondi al massimo si aggiorna «ultimo uso» (evita una scrittura per ogni chiamata). */
    public const int TOUCH_EVERY_SECONDS = 60;

    /**
     * Crea una chiave per l'utente e restituisce il modello e la chiave in chiaro.
     *
     * @param User $user Proprietario.
     * @param string $name Nome dell'agente (es. «Claude Code sul portatile»).
     * @param bool $canManageTasks Se l'agente può creare e modificare i task.
     *
     * @return array{token: AgentToken, plain: string}
     */
    public static function create(User $user, string $name, bool $canManageTasks): array
    {
        $plain = self::PREFIX . Str::random(self::RANDOM_LENGTH);

        $token = AgentToken::create([
            'user_id' => $user->id,
            'name' => $name,
            'token_hash' => self::hash($plain),
            'last_four' => substr($plain, -4),
            'can_manage_tasks' => $canManageTasks,
        ]);

        return ['token' => $token, 'plain' => $plain];
    }

    /**
     * Impronta di una chiave.
     *
     * @param string $plain Chiave in chiaro.
     *
     * @return string
     */
    public static function hash(#[\SensitiveParameter] string $plain): string
    {
        return hash('sha256', $plain);
    }

    /**
     * Chiave valida che corrisponde a quella ricevuta, con il suo utente; null se non esiste o è stata revocata.
     *
     * @param string $plain Chiave ricevuta nell'intestazione Authorization.
     *
     * @return AgentToken|null
     */
    public static function resolve(#[\SensitiveParameter] string $plain): ?AgentToken
    {
        if (! str_starts_with($plain, self::PREFIX)) {
            return null;
        }

        $token = AgentToken::with('user')->where('token_hash', self::hash($plain))->first();

        if ($token !== null && ($token->last_used_at === null || $token->last_used_at->diffInSeconds(CarbonImmutable::now()) >= self::TOUCH_EVERY_SECONDS)) {
            $token->forceFill(['last_used_at' => CarbonImmutable::now()])->saveQuietly();
        }

        return $token;
    }
}
