# Orbital — guida tecnica

Guida per sviluppare, configurare e pubblicare Orbital. Per la presentazione del progetto vedi [README.md](README.md) (inglese) o [README.it.md](README.it.md).

Dashboard personale per seguire i propri repository GitHub in un solo posto: pull request, aggiornamenti
Dependabot con merge in blocco, GitHub Actions, issue e una board di task per progetto. Funziona su desktop
e come PWA su telefono, in tema chiaro e scuro.

- **Backend**: Laravel 13 + [`thecorps/laravel-cqrs`](https://github.com/TheCorpsDev/laravel-cqrs), MySQL 8, Redis (cache, code)
- **Frontend**: React 19, Vite, TypeScript, Tailwind 4, TanStack Query, Radix UI, PWA (vite-plugin-pwa)
- **GitHub**: GitHub App (permessi solo sui repo scelti, webhook in tempo reale) e login con un solo account autorizzato
- **Notifiche**: in app, Telegram, push web (VAPID), email con Resend
- **Tempo reale**: Laravel Reverb (WebSocket su `/ws`): board, task e progetti si aggiornano da soli quando li modifica un agente MCP, Telegram o un altro dispositivo
- **Assistente vocale**: task dettati nell'app o con un vocale al bot Telegram, compilati dall'AI di Groq (piano gratuito, chiave di ogni utente) e creati solo dopo conferma
- **Design**: "A Cristallo" (vetro, chiaro e scuro, desktop, tablet e telefono) — prototipo navigabile in `design/prototipo-a/`; token e CSS in `frontend/src/index.css` e `frontend/src/styles/`

Le regole di sviluppo sono in [`CLAUDE.md`](CLAUDE.md).

## Avvio in locale

```bash
docker compose up -d --build
docker compose exec app php artisan migrate
```

Dati dimostrativi (accesso con `demo@orbital.test` / `demo-password`):

```bash
docker compose exec app php artisan db:seed --class=DemoSeeder
```

| Servizio | Indirizzo |
|---|---|
| Frontend (Vite) | http://localhost:5175 |
| API (nginx) | http://localhost:8082/api/v1 |
| Health check | http://localhost:8082/healthz |
| WebSocket (Reverb) | ws://localhost:5175/ws (inoltrato da Vite al servizio `reverb`) |
| Mailpit | http://localhost:8026 |
| MySQL | localhost:3307 |
| Redis | localhost:6380 |

In locale i webhook di GitHub non arrivano: i dati si aggiornano con lo schedulatore (`orbital:sync`) e con il
bottone Sincronizza.

## Controlli

```bash
docker compose exec app php artisan test --parallel
docker compose exec app vendor/bin/phpstan analyse
docker compose exec app vendor/bin/deptrac analyse
docker compose exec app vendor/bin/pint --test
docker compose exec frontend npm run lint
docker compose exec frontend npm run build
```

Test: 359 (Pest). PHPStan livello 5 e Deptrac senza errori.

## Comandi Artisan

| Comando | Quando gira | Cosa fa |
|---|---|---|
| `orbital:sync [--force]` | ogni minuto | Accoda la sincronizzazione dei repository scaduti (intervallo in Impostazioni) |
| `orbital:notify-ready` | ogni 30 minuti | Un solo avviso per le PR Dependabot diventate pronte al merge |
| `orbital:digest` | ogni giorno alle 8:00 | Email di riepilogo (giornaliera o il lunedì) |
| `orbital:uptime [--force]` | ogni minuto | Legge lo stato dei monitor di Uptime Kuma quando è passato l'intervallo scelto |
| `model:prune` (`UptimeHeartbeat`) | ogni giorno | Elimina i controlli di Uptime Kuma più vecchi di 30 giorni |
| `orbital:vapid` | a mano | Genera le chiavi VAPID per le notifiche push |
| `orbital:telegram-webhook [--remove]` | a mano, al deploy | Registra il webhook del bot (APP_URL + `TELEGRAM_WEBHOOK_SECRET`) |
| `orbital:telegram-poll [--once]` | a mano, in locale | Ascolta il bot senza webhook (Telegram non raggiunge localhost) |
| `sanctum:prune-expired` | ogni giorno | Rimuove i token scaduti |

## Endpoint

Tutte le rotte sono sotto `/api/v1`; quelle oltre l'accesso richiedono il token Bearer.

| Area | Rotte |
|---|---|
| Salute | `GET /healthz`, `GET /up/live`, `GET /health` |
| Accesso | `GET auth/github/redirect`, `GET auth/github/callback`, `POST auth/github/exchange`, `POST auth/login`, `POST auth/two-factor/challenge` (5/min) |
| Sessione | `GET me`, `POST auth/logout`, `POST auth/logout-everywhere`, `GET auth/sessions`, `DELETE auth/sessions/{id}`, `POST onboarding/complete` |
| Verifica in due passaggi | `POST auth/two-factor/setup`, `POST auth/two-factor/confirm`, `POST auth/two-factor/disable` |
| GitHub App | `GET github/app`, `POST github/installations`, `POST github/installations/{id}/sync`, `POST github/webhook` (firma HMAC) |
| Repository e insiemi | `GET repositories`, `PATCH repositories/{id}` (segui, `project_id` + `role` per spostarlo, `own_project`), `PATCH repositories/{id}/settings`, `PUT repositories/selection`, `GET·POST groups`, `PATCH·DELETE groups/{id}`, `PUT groups/order` |
| Agenti (MCP) | `GET·POST agents/tokens` (la chiave in chiaro torna solo alla creazione), `DELETE agents/tokens/{id}`; server MCP su `POST /api/mcp` con `Authorization: Bearer orb_…` |
| Ruoli dei repository | `GET·POST repository-roles`, `PUT repository-roles/order`, `PATCH·DELETE repository-roles/{id}` (nome, colore, icona e descrizione; eliminando un ruolo in uso si indica `move_to`) |
| Progetti (uno o più repository, ognuno con un ruolo) | `GET overview`, `POST sync`, `GET·POST projects`, `GET·PATCH·DELETE projects/{id}` (elimina solo se vuoto), `PUT projects/order` (ordine personale), `POST·DELETE projects/{id}/logo`, `GET projects/{id}/logo` (link firmato), `GET projects/{id}/info` (`?repository=`, dati GitHub in cache, `?aggiorna=1`), `POST projects/{id}/sync`; le liste PR, issue e run accettano `project_id` |
| Pull request | `GET pull-requests`, `GET pull-requests/{id}`, `POST pull-requests/{id}/merge`, `POST pull-requests/merge`, `POST pull-requests/rebase`, `POST pull-requests/ignore`, `POST pull-requests/{id}/auto-merge`, `POST pull-requests/{id}/close`, `POST pull-requests/{id}/comments` |
| Actions | `GET runs`, `GET runs/health`, `GET runs/{id}`, `GET runs/{id}/jobs/{job}/log`, `POST runs/rerun`, `POST runs/{id}/cancel` |
| Issue | `GET issues` |
| Board e aree | `GET boards`, `PATCH boards/name`, `POST boards/columns`, `PUT boards/columns/order`, `PATCH·DELETE boards/columns/{id}`, `POST·DELETE boards/projects/{id}/customize`, `POST boards/areas`, `PATCH·DELETE boards/areas/{id}`, `POST·DELETE boards/areas/{id}/customize` |
| Task | `GET·POST tasks` (al massimo 200 task per richiesta, con `limit` e `offset`; `project_id`, `area_id` oppure `project_ids` per più progetti; `type` fix|feature, predefinito fix), `GET tasks/summary` (task per stato e primi 30 di ciascuno, per la Panoramica), `GET tasks/board` (filtri a scelta multipla: `project_ids`, `area_ids`, `group_ids`, `priorities`, `types`, `statuses`), `GET·PATCH·DELETE tasks/{id}`, `POST tasks/{id}/move` (`before_id`/`after_id` indicano i vicini; 422 se la board del task non ha una colonna con quel significato), `POST tasks/{id}/checklist`, `PUT tasks/{id}/checklist/order`, `PATCH·DELETE tasks/{id}/checklist/{item}`, `POST tasks/{id}/attachments` (max 20 MB, 20 file), `DELETE tasks/{id}/attachments/{file}`, `GET tasks/{id}/attachments/{file}` (link firmato, senza token) |
| Notifiche | `GET notifications`, `POST notifications/read`, `GET·PATCH notifications/settings`, `POST notifications/telegram/start`, `POST notifications/telegram/confirm`, `DELETE notifications/telegram`, `POST notifications/test`, `POST notifications/mute`, `POST·DELETE notifications/push` |
| Intelligenza artificiale | `GET·PATCH ai/settings`, `PUT·DELETE ai/groq-key` (5/min), `POST ai/task-drafts` (testo, 20/min), `POST ai/task-drafts/audio` (20/min), `GET ai/task-drafts/{id}`, `POST ai/task-drafts/{id}/complete`, `POST telegram/webhook` (segreto) |
| Uptime Kuma | `GET·PUT·DELETE uptime-kuma` (PUT 10/min), `POST uptime-kuma/check` (10/min), `GET uptime-monitors[?project_id=]`, `PATCH uptime-monitors/{id}` |
| Tempo reale | `GET realtime` (chiave pubblica, percorso e canale), `POST broadcasting/auth` (firma del canale privato) |
| Altro | `GET search`, `GET·PATCH settings` |

## Fasi

| Fase | Contenuto | Stato |
|---|---|---|
| 0 | Docker, Laravel + CQRS, React con token del design, intestazione e barra mobile | ✅ |
| 1 | Login GitHub (allowlist), GitHub App, primo avvio con scelta repository e insiemi | ✅ |
| 2 | Sincronizzazione (API + webhook), Panoramica, Dettaglio progetto | ✅ |
| 3 | Centro Dependabot, Dettaglio PR, merge singolo e in blocco, auto-merge | ✅ |
| 4 | Actions, Dettaglio esecuzione con job e log, riesecuzione | ✅ |
| 5 | Issue | ✅ |
| 6 | Board task: Kanban, Lista, Calendario, Dettaglio e Nuovo task | ✅ |
| 7 | Notifiche in app, Telegram, push PWA, email; 2FA e sessioni; Impostazioni complete | ✅ |
| 8 | Ricerca ⌘K, PWA installabile e offline, deploy in produzione | ✅ |

## GitHub App

Una sola app fa sia il login sia l'accesso ai repository. In GitHub: Settings → Developer settings →
GitHub Apps → New GitHub App.

| Campo | Valore |
|---|---|
| Homepage URL | `https://orbital.example.com` |
| Callback URL | `https://orbital.example.com/api/v1/auth/github/callback` (in locale aggiungi `http://localhost:8082/api/v1/auth/github/callback`) |
| Request user authorization during installation | no |
| Setup URL | `https://orbital.example.com/primo-avvio`, con "Redirect on update" |
| Webhook URL | `https://orbital.example.com/api/v1/github/webhook`, con un segreto casuale |
| Permessi del repository | Actions: lettura e scrittura · Checks: lettura · Commit statuses: lettura · Contents: lettura e scrittura · Dependabot alerts: lettura · Issues: lettura e scrittura · Metadata: lettura · Pull requests: lettura e scrittura |
| Permessi dell'account | Email addresses: lettura |
| Eventi | Check run, Check suite, Issues, Pull request, Push, Release, Status, Workflow run |
| Dove si può installare | Solo su questo account |

Dalla pagina dell'app servono: App ID, nome (slug), Client ID, un Client secret e una chiave privata (`.pem`).

## Assistente vocale

- Ogni utente crea gratis una chiave su [console.groq.com](https://console.groq.com) (**senza** aggiungere un metodo di
  pagamento: sul piano gratuito oltre i limiti Groq risponde 429, non addebita) e la incolla in Impostazioni ›
  Intelligenza artificiale. Il server la prova, la salva cifrata con `APP_KEY` e mostra solo le ultime 4 cifre.
- Nell'app il browser trascrive la voce; dove non può (Firefox) l'audio va a Whisper su Groq. L'AI riscrive il testo e
  compila i campi, ogni id restituito viene controllato; senza chiave o oltre i limiti il testo finisce nella descrizione.
- Telegram: un vocale o un messaggio al bot dalla chat collegata → riepilogo con ✅ Crea, ✏️ Modifica nell'app, ❌ Annulla.
  In produzione `TELEGRAM_WEBHOOK_SECRET` nel `.env` e `php artisan orbital:telegram-webhook`; in locale
  `php artisan orbital:telegram-poll`. I messaggi vengono gestiti dalla coda (`queue`).

## Uptime Kuma

- In Uptime Kuma › Impostazioni › Chiavi API crea una chiave e incollala con l'indirizzo in Impostazioni › Uptime Kuma.
  Orbital la prova su `/metrics` (Basic Auth con utente vuoto), la salva cifrata con `APP_KEY` e mostra solo le ultime 4 cifre.
- `orbital:uptime` legge `/metrics` ogni 1, 5 o 15 minuti: stato, tempo di risposta e giorni alla scadenza del certificato.
  `/metrics` non espone l'uptime, quindi Orbital registra un controllo per monitor a ogni lettura e calcola da lì l'uptime
  di 24 ore e 30 giorni e gli ultimi 30 controlli (lo storico parte dal collegamento).
- Ogni monitor si collega a un progetto (di solito uno per app). Quando un monitor collegato va giù o torna su parte
  l'avviso «Servizio giù» (matrice in Impostazioni › Notifiche). I monitor nuovi arrivano senza progetto; quelli spariti
  da Uptime Kuma vengono eliminati se non sono collegati, altrimenti restano segnalati come mancanti.

## Tempo reale

I comandi che modificano task, board e progetti sono marcati `#[BroadcastsChanges]`: dopo il commit il `BroadcastChangesBehavior`
trasmette `workspace.changed` (solo gli argomenti `tasks`, `boards`, `projects` o `uptime`, mai il contenuto) sul canale privato
`orbital.workspace` tramite Reverb. Il frontend (`useRealtime`, pusher-js) ricarica solo le query toccate e,
dopo una riconnessione, tutto. Il dispositivo che ha fatto la modifica manda `X-Socket-ID` e non riceve l'eco.
Se Reverb non risponde la modifica resta salvata; senza `BROADCAST_CONNECTION=reverb` il frontend non apre il WebSocket.

## Server MCP per gli agenti

Claude Code, Codex e gli altri agenti si collegano a Orbital con il Model Context Protocol (pacchetto `laravel/mcp`).
Ogni agente usa una propria chiave (`orb_…`), creata in Impostazioni › Agenti: si vede una sola volta, nel database
resta l'impronta SHA-256, si revoca quando vuoi. Una chiave è in sola lettura oppure può anche gestire i task;
nessuna chiave agisce su GitHub (niente merge, riesecuzioni o annullamenti).

| Strumenti | Cosa fanno |
|---|---|
| `list_projects`, `get_project` | Progetti con repository, CI, PR, Dependabot, issue, task e statistiche |
| `list_pull_requests`, `list_workflow_runs`, `list_issues` | PR aperte, esecuzioni di Actions, issue (con filtri) |
| `list_tasks`, `get_task`, `list_boards`, `search` | Task con filtri multipli, dettaglio con checklist, board e colonne, ricerca |
| `create_task`, `update_task`, `delete_task` | Solo con il permesso sui task |
| `add_checklist_item`, `update_checklist_item`, `delete_checklist_item` | Solo con il permesso sui task |

Collegamento (l'indirizzo esatto è in Impostazioni › Agenti):

```bash
claude mcp add --transport http orbital https://orbital.example.com/api/mcp --header "Authorization: Bearer orb_…"
```

Codex, in `~/.codex/config.toml`, con la chiave nella variabile d'ambiente `ORBITAL_MCP_TOKEN`:

```toml
[mcp_servers.orbital]
url = "https://orbital.example.com/api/mcp"
bearer_token_env_var = "ORBITAL_MCP_TOKEN"
```

## Deploy

Orbital si pubblica come due immagini Docker (`api` per PHP-FPM, `web` per nginx con il frontend già compilato).
Il flusso previsto: push su `main` → GitHub Action (test, analisi, build) → registro Docker Hub → il tuo server.
La workflow `.github/workflows/publish-images.yml` pubblica solo dove la variabile `DOCKERHUB_REPOSITORY` è impostata:
nei fork esegue i controlli e basta.

Nel repository GitHub imposta:

| Tipo | Nome | Valore |
|---|---|---|
| Secret | `DOCKERHUB_USERNAME` | utente Docker Hub |
| Secret | `DOCKERHUB_TOKEN` | token con permesso di scrittura |
| Secret | `DOCKERHUB_CLEANUP_TOKEN` | facoltativo: token che può elencare ed eliminare tag (conserva le ultime 3 immagini) |
| Variabile | `DOCKERHUB_REPOSITORY` | nome del repository Docker Hub |
| Variabile | `DOCKERHUB_IMAGE_PREFIX` | facoltativa, predefinita `orbital`: i tag sono `<prefisso>-api-production` e `<prefisso>-web-production` |

Prima installazione sul server (qualsiasi host con Docker Compose):

1. Copia `deploy/compose.example.yml` come `compose.yml` e `deploy/.env.example` come `.env`, poi compila i valori.
2. Metti la chiave privata della GitHub App in `github-app.pem`, accanto al `compose.yml`, leggibile dall'utente 1000.
3. Genera `APP_KEY` e le chiavi VAPID con l'immagine pubblicata:
   `docker run --rm --entrypoint php <utente>/<repository>:orbital-api-production artisan key:generate --show`
   `docker run --rm --entrypoint php <utente>/<repository>:orbital-api-production artisan orbital:vapid`
4. `docker compose up -d`, poi `docker compose exec app php artisan migrate --force`.
5. Metti davanti a `orbital_nginx:80` un reverse proxy con TLS (Nginx Proxy Manager, Caddy, Traefik…) sulla rete indicata da
   `PROXY_NETWORK`, con il supporto WebSocket attivo (tempo reale su `/ws`).

Per aggiornare: `docker compose pull && docker compose up -d`, poi di nuovo le migrazioni. Un servizio come
[Watchtower](https://containrrr.dev/watchtower/) o uno script che confronta i digest può farlo da solo.
