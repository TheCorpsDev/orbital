<p align="center">
  <img src="brand/orbital-mark.svg" width="88" height="88" alt="Logo di Orbital">
</p>

<h1 align="center">Orbital</h1>

<p align="center"><strong>Tutti i tuoi progetti in orbita.</strong></p>

<p align="center"><a href="README.md">English</a> · <strong>Italiano</strong> · <a href="README.tecnico.md">Guida tecnica</a></p>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-3D5BF0?style=flat-square&labelColor=0b1020" alt="Licenza: MIT">
  <img src="https://img.shields.io/badge/PWA-installabile-3D5BF0?style=flat-square&labelColor=0b1020" alt="PWA installabile">
  <img src="https://img.shields.io/badge/uso-personale-3D5BF0?style=flat-square&labelColor=0b1020" alt="Uso personale">
</p>

Orbital è una dashboard personale per seguire i propri repository GitHub in un solo posto: pull request, aggiornamenti Dependabot da unire in blocco, GitHub Actions, issue e una board di task per ogni progetto. Funziona su desktop e come app installabile su telefono, in tema chiaro e scuro.

È pensata per **una persona** (o una cerchia molto piccola): installi la tua copia, colleghi la tua GitHub App e decidi quali account possono entrare. Nessun servizio ospitato, nessuna analisi di utilizzo.

## Perché Orbital

Quando tieni vivi una decina di repository le domande utili sono sempre le stesse: cosa è rosso, cosa aspetta me, quale dipendenza posso aggiornare adesso. Orbital risponde in una sola schermata e ti lascia agire senza aprire ogni repository.

- Una panoramica di tutti i progetti: stato della CI, pull request aperte, aggiornamenti Dependabot, issue e task.
- Più repository possono appartenere allo stesso progetto, ognuno con un ruolo (codice, deploy…).
- Tutto si aggiorna da solo, con i webhook di GitHub e un canale in tempo reale.
- I tuoi agenti possono leggere i dati e gestire i task, ma non toccano mai GitHub.

## Funzioni

### Pull request e Dependabot

- Centro Dependabot con gli aggiornamenti raggruppati per rischio (patch, minor, major) e per esito della CI.
- Unisci una pull request o molte insieme, con rebase, auto-merge, ignora e chiudi.
- Dettaglio della pull request con commenti, controlli e stato di unione.
- Un solo avviso quando gli aggiornamenti diventano pronti, non uno per pull request.

### GitHub Actions e issue

- Salute dei workflow per progetto, dettaglio di ogni esecuzione con job e log, riesecuzione e annullamento.
- Issue di tutti i repository seguiti, con filtri.

### Board dei task

- Una board Kanban per progetto, più le **aree** (board senza repository) per tutto il resto: idee, faccende sul server…
- Viste Kanban, lista e calendario, priorità, tipo fix o feature, checklist e allegati (anche incollando uno screenshot dagli appunti).
- Collega un task a una pull request o a una issue; le modifiche compaiono in tempo reale su tutti i dispositivi aperti.

### Assistente vocale

- Detta un task nell'app o manda un vocale al bot Telegram: l'AI compila progetto, priorità e checklist e non crea nulla finché non confermi.
- Ogni utente usa la propria chiave gratuita di Groq, salvata cifrata.

### Notifiche

- In app, Telegram, push web ed e-mail, con una matrice di impostazioni per evento e un riepilogo giornaliero o settimanale.
- Integrazione facoltativa con [Uptime Kuma](https://github.com/louislam/uptime-kuma): stato dei monitor, tempo di risposta e scadenza dei certificati per progetto.

### Per i tuoi agenti (MCP)

- Un server MCP con cui Claude Code, Codex e altri agenti elencano progetti, pull request, esecuzioni e issue, e creano o aggiornano task.
- Ogni agente ha una chiave propria e revocabile, di sola lettura o con il permesso sui task. Nessuna chiave agisce su GitHub.

### Account e sicurezza

- Accesso con GitHub limitato a una lista di account autorizzati, verifica in due passaggi facoltativa, elenco delle sessioni ed uscita da tutti i dispositivi.
- Una GitHub App con permessi solo sui repository che scegli.
- Le chiavi incollate dagli utenti (Groq, Uptime Kuma) sono salvate cifrate; le chiavi degli agenti restano solo come impronta SHA-256.

### App installabile

- PWA per iPhone e Android, con barra a capsula sul telefono e barra laterale su tablet e desktop.
- Il design, «A Cristallo», è un'estetica a vetro in chiaro e scuro, documentata da un prototipo navigabile in [`design/prototipo-a/`](design/prototipo-a/).

## Schermate

### Telefono

| Oggi | Dependabot | Board |
| :---: | :---: | :---: |
| <img src="docs/media/screenshots/dark-home.webp" width="240" alt="Oggi"> | <img src="docs/media/screenshots/dark-dependabot.webp" width="240" alt="Dependabot"> | <img src="docs/media/screenshots/dark-board.webp" width="240" alt="Board"> |

| GitHub Actions | Tema chiaro | Board in chiaro |
| :---: | :---: | :---: |
| <img src="docs/media/screenshots/dark-actions.webp" width="240" alt="GitHub Actions"> | <img src="docs/media/screenshots/light-home.webp" width="240" alt="Tema chiaro"> | <img src="docs/media/screenshots/light-board.webp" width="240" alt="Board in chiaro"> |

### Desktop

<img src="docs/media/screenshots/desktop-home.webp" alt="Panoramica su desktop">

<p align="center">
  <img src="docs/media/screenshots/desktop-board.webp" width="49%" alt="Board dei task su desktop">
  <img src="docs/media/screenshots/desktop-dependabot.webp" width="49%" alt="Centro Dependabot su desktop">
</p>

<sub>Le schermate mostrano alcuni progetti pubblici dell'autore, con pull request, aggiornamenti ed esecuzioni CI di esempio.</sub>

## Tecnologie

Laravel 13 con [`thecorps/laravel-cqrs`](https://github.com/TheCorpsDev/laravel-cqrs), MySQL 8, Redis e Laravel Reverb sul backend; React 19, Vite, TypeScript, Tailwind 4, TanStack Query e Radix UI sul frontend; Docker Compose per lo sviluppo e la produzione.

Installazione locale, controlli, endpoint, configurazione della GitHub App e pubblicazione sono nella [guida tecnica](README.tecnico.md). Avvio rapido:

```bash
docker compose up -d --build
docker compose exec app php artisan migrate
docker compose exec app php artisan db:seed --class=DemoSeeder   # dati dimostrativi, facoltativo
```

Poi apri http://localhost:5175 (accesso demo: `demo@orbital.test` / `demo-password`).

## Licenza

Rilasciato con licenza [MIT](LICENSE). Per segnalare una vulnerabilità segui [SECURITY.md](SECURITY.md).

---

Orbital è un progetto personale, condiviso così com'è.
