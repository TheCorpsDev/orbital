<p align="center">
  <img src="brand/orbital-mark.svg" width="88" height="88" alt="Orbital logo">
</p>

<h1 align="center">Orbital</h1>

<p align="center"><strong>All your projects, in orbit.</strong></p>

<p align="center"><strong>English</strong> · <a href="README.it.md">Italiano</a> · <a href="README.tecnico.md">Technical guide (Italian)</a></p>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-3D5BF0?style=flat-square&labelColor=0b1020" alt="License: MIT">
  <img src="https://img.shields.io/badge/PWA-installable-3D5BF0?style=flat-square&labelColor=0b1020" alt="Installable PWA">
  <img src="https://img.shields.io/badge/use-personal-3D5BF0?style=flat-square&labelColor=0b1020" alt="Personal use">
</p>

Orbital is a personal dashboard to follow your own GitHub repositories in one place: pull requests, Dependabot updates you can merge in bulk, GitHub Actions, issues and a task board for every project. It works on desktop and as an installable app on your phone, in light and dark themes.

It is built for **one person** (or a very small circle): you install your own copy, connect your own GitHub App and decide which accounts can sign in. There is no hosted service and no analytics.

> The app interface is in Italian. Texts live in `frontend/src/locales/`, with an English file next to the Italian one.

## Why Orbital

When you keep a dozen repositories alive, the useful questions are always the same: what is red, what is waiting for me, which dependency can I update right now. Orbital answers them on a single screen and lets you act without opening each repository.

- One overview of every project: CI health, open pull requests, Dependabot updates, issues and tasks.
- Several repositories can belong to the same project, each with a role (code, deploy…).
- Everything updates by itself, through GitHub webhooks and a real-time channel.
- Your agents can read it and manage your tasks, never touch GitHub.

## Features

### Pull requests and Dependabot

- A Dependabot center with updates grouped by risk (patch, minor, major) and by CI result.
- Merge one pull request, or many at once, with rebase, auto-merge, ignore and close.
- Pull request detail with comments, checks and mergeability.
- A single notice when updates become ready to merge, instead of one per pull request.

### GitHub Actions and issues

- Workflow health per project, run detail with jobs and logs, rerun and cancel.
- Issues from every followed repository, with filters.

### Task board

- A Kanban board for each project, plus **areas** (boards without repositories) for everything else: ideas, server chores…
- Board, list and calendar views, priorities, fix or feature type, checklists and attachments (paste a screenshot straight from the clipboard).
- Link a task to a pull request or an issue; changes show up on every open device in real time.

### Voice assistant

- Dictate a task in the app or send a voice message to your Telegram bot: the AI fills in project, priority and checklist, and nothing is created until you confirm.
- Each user brings their own free Groq key, stored encrypted.

### Notifications

- In app, Telegram, web push and e-mail, with a settings matrix per event and a daily or weekly digest.
- Optional [Uptime Kuma](https://github.com/louislam/uptime-kuma) integration: monitor status, response time and certificate expiry per project.

### For your agents (MCP)

- An MCP server so Claude Code, Codex and other agents can list projects, pull requests, runs and issues, and create or update tasks.
- Every agent has its own revocable key, read-only or with task permissions. No key can act on GitHub.

### Accounts and security

- GitHub sign-in restricted to an allowlist, optional two-step verification, session list and sign-out everywhere.
- A GitHub App with permissions only on the repositories you choose.
- Keys that users paste in (Groq, Uptime Kuma) are saved encrypted; agent keys are stored only as SHA-256 digests.

### Installable app

- PWA for iPhone and Android, with a capsule bar on phones and a side bar on tablets and desktops.
- The design, "A Cristallo", is a glass look in light and dark, documented by a navigable prototype in [`design/prototipo-a/`](design/prototipo-a/).

## Screenshots

### Phone

| Today | Dependabot | Board |
| :---: | :---: | :---: |
| <img src="docs/media/screenshots/dark-home.webp" width="240" alt="Today"> | <img src="docs/media/screenshots/dark-dependabot.webp" width="240" alt="Dependabot"> | <img src="docs/media/screenshots/dark-board.webp" width="240" alt="Board"> |

| GitHub Actions | Light theme | Light board |
| :---: | :---: | :---: |
| <img src="docs/media/screenshots/dark-actions.webp" width="240" alt="GitHub Actions"> | <img src="docs/media/screenshots/light-home.webp" width="240" alt="Light theme"> | <img src="docs/media/screenshots/light-board.webp" width="240" alt="Light board"> |

### Desktop

<img src="docs/media/screenshots/desktop-home.webp" alt="Desktop overview">

<p align="center">
  <img src="docs/media/screenshots/desktop-board.webp" width="49%" alt="Task board on desktop">
  <img src="docs/media/screenshots/desktop-dependabot.webp" width="49%" alt="Dependabot center on desktop">
</p>

<sub>The screenshots show some of the author's public projects, with sample pull requests, updates and CI runs.</sub>

## Tech stack

Laravel 13 with [`thecorps/laravel-cqrs`](https://github.com/TheCorpsDev/laravel-cqrs), MySQL 8, Redis and Laravel Reverb on the back end; React 19, Vite, TypeScript, Tailwind 4, TanStack Query and Radix UI on the front end; Docker Compose for local work and production.

Local setup, checks, endpoints, GitHub App configuration and deployment are covered in the [technical guide](README.tecnico.md) (in Italian). Quick start:

```bash
docker compose up -d --build
docker compose exec app php artisan migrate
docker compose exec app php artisan db:seed --class=DemoSeeder   # optional demo data
```

Then open http://localhost:5175 (demo sign-in: `demo@orbital.test` / `demo-password`).

## License

Released under the [MIT](LICENSE) license. To report a vulnerability, follow [SECURITY.md](SECURITY.md).

---

Orbital is a personal project, shared as it is.
