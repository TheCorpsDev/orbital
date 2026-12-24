<?php

namespace App\Support;

/**
 * Regole e durate di dominio usate in più punti del backend.
 */
final class BusinessRules
{
    /** Lunghezza dei codici casuali (state OAuth, codice di scambio del login). */
    public const TOKEN_LENGTH = 64;

    /** Validità in secondi dello state OAuth tra redirect a GitHub e callback. */
    public const OAUTH_STATE_TTL_SECONDS = 600;

    /** Validità in secondi del codice monouso che il frontend scambia con il token. */
    public const LOGIN_CODE_TTL_SECONDS = 60;

    /** Durata del token di installazione GitHub in cache: GitHub lo rilascia per 60 minuti. */
    public const INSTALLATION_TOKEN_CACHE_SECONDS = 3300;

    /** Durata del JWT della GitHub App: GitHub accetta al massimo 10 minuti. */
    public const APP_JWT_TTL_SECONDS = 540;

    /** Anticipo dell'emissione del JWT per tollerare l'orologio sfasato rispetto a GitHub. */
    public const APP_JWT_CLOCK_SKEW_SECONDS = 60;

    /** Durata in minuti dei token di accesso Sanctum (30 giorni, adatto alla PWA). */
    public const ACCESS_TOKEN_TTL_MINUTES = 43200;

    /** Tentativi di login con password consentiti al minuto per IP. */
    public const LOGIN_ATTEMPTS_PER_MINUTE = 5;

    /** Lunghezza massima del nome di un insieme. */
    public const GROUP_NAME_MAX_LENGTH = 40;

    /** Secondi in cui un job di sincronizzazione dello stesso repository resta unico. */
    public const int SYNC_JOB_UNIQUE_SECONDS = 60;

    /** Chiave dell'impostazione "Sincronizza ogni". */
    public const string SETTING_SYNC_INTERVAL = 'sync_interval_minutes';

    /** Intervallo di sincronizzazione predefinito, in minuti. */
    public const int DEFAULT_SYNC_INTERVAL_MINUTES = 15;

    /** Intervalli selezionabili in Impostazioni › Repository (minuti). */
    public const array SYNC_INTERVALS = [5, 15, 60];

    /** Giorni considerati per il tasso di successo della CI. */
    public const int CI_SUCCESS_WINDOW_DAYS = 30;

    /** Lunghezza massima di un commento (limite di GitHub). */
    public const int COMMENT_MAX_LENGTH = 65536;

    /** Byte massimi di una colonna TEXT di MySQL: i testi di GitHub possono superarli. */
    public const int TEXT_COLUMN_MAX_BYTES = 65535;

    /** Lunghezza massima del titolo di un task (e di una voce di checklist). */
    public const int TASK_TITLE_MAX_LENGTH = 255;

    /** Lunghezza massima della descrizione di un task. */
    public const int TASK_DESCRIPTION_MAX_LENGTH = 10000;

    /** Voci massime nella checklist iniziale di un task. */
    public const int CHECKLIST_MAX_ITEMS = 50;

    /** Ora a cui finisce il silenzio "Fino a domattina". */
    public const string MORNING_TIME = '08:00';

    /** Secondi entro cui completare l'accesso con il codice 2FA. */
    public const int TWO_FACTOR_CHALLENGE_TTL_SECONDS = 300;

    /** Codici errati ammessi per ogni sfida 2FA, poi la sfida viene annullata. */
    public const int TWO_FACTOR_MAX_ATTEMPTS = 5;

    /** Secondi in cui un codice 2FA già usato viene rifiutato: tutta la sua validità, tolleranza compresa. */
    public const int TWO_FACTOR_CODE_REUSE_SECONDS = 90;

    /** Lunghezza massima del nome di una board o di una colonna. */
    public const int BOARD_NAME_MAX_LENGTH = 60;

    /** Lunghezza massima del nome di una chiave degli agenti MCP. */
    public const int AGENT_TOKEN_NAME_MAX_LENGTH = 60;

    /** Chiamate al server MCP al minuto per chiave. */
    public const int MCP_CALLS_PER_MINUTE = 120;

    /** Lunghezza massima della descrizione di un tag. */
    public const int GROUP_DESCRIPTION_MAX_LENGTH = 200;

    /** Lunghezza massima del nome di un ruolo dei repository. */
    public const int ROLE_NAME_MAX_LENGTH = 40;

    /** Lunghezza massima della descrizione di un ruolo dei repository. */
    public const int ROLE_DESCRIPTION_MAX_LENGTH = 200;

    /** Lunghezza massima del nome di un progetto. */
    public const int PROJECT_NAME_MAX_LENGTH = 100;

    /** Lunghezza massima della descrizione di un progetto. */
    public const int PROJECT_DESCRIPTION_MAX_LENGTH = 500;

    /** Secondi di cache della scheda Info di un progetto (dati letti da GitHub). */
    public const int PROJECT_INFO_CACHE_SECONDS = 900;

    /** Secondi in cui la scheda Info mostra subito il dato scaduto mentre lo rilegge da GitHub in sottofondo. */
    public const int PROJECT_INFO_STALE_SECONDS = 604800;

    /** Dimensione massima del logo di un progetto in KB (2 MB). */
    public const int LOGO_MAX_KB = 2048;

    /** Ore entro cui confermare una bozza di task dettata su Telegram. */
    public const int TASK_DRAFT_TTL_HOURS = 48;

    /** Lunghezza massima del testo dettato o scritto per creare un task. */
    public const int DICTATION_MAX_LENGTH = 4000;

    /** Dimensione massima di un audio da trascrivere in KB (limite di Groq: 25 MB). */
    public const int DICTATION_AUDIO_MAX_KB = 25600;

    /** Lunghezza massima della chiave API di Groq. */
    public const int GROQ_KEY_MAX_LENGTH = 200;

    /** Tentativi al minuto per salvare una chiave Groq. */
    public const int GROQ_KEY_ATTEMPTS_PER_MINUTE = 5;

    /** Dettature al minuto per utente. */
    public const int DICTATIONS_PER_MINUTE = 20;

    /** Progetti massimi per un task creato su più progetti. */
    public const int TASK_GROUP_MAX_PROJECTS = 100;

    /** Allegati massimi per task. */
    public const int TASK_ATTACHMENTS_MAX = 20;

    /** Dimensione massima di un allegato in KB (20 MB). */
    public const int ATTACHMENT_MAX_KB = 20480;

    /** Voci massime elencate in un'email (le altre sono riassunte in «e altre N»). */
    public const int EMAIL_MAX_ITEMS = 20;

    /** Tentativi per scaricare un file inviato al bot Telegram (getFile + download). */
    public const int TELEGRAM_DOWNLOAD_ATTEMPTS = 3;

    /** Attesa in millisecondi tra un tentativo di download da Telegram e il successivo. */
    public const int TELEGRAM_DOWNLOAD_RETRY_MS = 1000;

    /** Intervalli selezionabili per leggere lo stato di Uptime Kuma (minuti). */
    public const array UPTIME_INTERVALS = [1, 5, 15];

    /** Intervallo predefinito di lettura di Uptime Kuma, in minuti. */
    public const int DEFAULT_UPTIME_INTERVAL_MINUTES = 1;

    /** Margine in secondi sull'intervallo: lo scheduler non parte sempre allo stesso secondo. */
    public const int UPTIME_SCHEDULE_TOLERANCE_SECONDS = 10;

    /** Giorni dell'uptime lungo (e dello storico dei controlli conservato). */
    public const int UPTIME_WINDOW_DAYS = 30;

    /** Secondi in cui l'uptime lungo resta in cache. */
    public const int UPTIME_WINDOW_CACHE_SECONDS = 300;

    /** Ore dell'uptime breve. */
    public const int UPTIME_RECENT_HOURS = 24;

    /** Ultimi controlli restituiti per ogni monitor (barrette nella scheda del progetto). */
    public const int UPTIME_HEARTBEATS_SHOWN = 30;

    /** Lunghezza massima dell'indirizzo di Uptime Kuma. */
    public const int UPTIME_URL_MAX_LENGTH = 255;

    /** Lunghezza massima della chiave API di Uptime Kuma. */
    public const int UPTIME_KEY_MAX_LENGTH = 255;

    /** Cifre finali della chiave API di Uptime Kuma mostrate nelle impostazioni. */
    public const int UPTIME_KEY_VISIBLE_DIGITS = 4;

    /** Salvataggi del collegamento e letture manuali di Uptime Kuma al minuto. */
    public const int UPTIME_KUMA_ATTEMPTS_PER_MINUTE = 10;

    /** Decimali dell'uptime restituito dall'API. */
    public const int UPTIME_PERCENT_DECIMALS = 2;

    /** Voci elencate al massimo in un avviso Telegram cumulativo. */
    public const int TELEGRAM_MAX_ITEMS = 10;
}
