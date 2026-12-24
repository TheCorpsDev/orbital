# CLAUDE.md — Istruzioni operative per Orbital

Leggi questo file integralmente prima di fare qualsiasi cosa in questo progetto.
Queste regole sono convenzioni obbligatorie del proprietario, valide anche quando non vengono citate nella richiesta.

Orbital è una dashboard personale per seguire i propri repository GitHub: pull request, aggiornamenti Dependabot,
GitHub Actions, issue e una board di task per progetto. Backend Laravel 13 + `thecorps/laravel-cqrs`,
frontend React (Vite + TypeScript + Tailwind 4), PWA. Un solo account autorizzato.

---

## Design: va seguito alla lettera

Il design è definitivo e sta nel prototipo navigabile **"A Cristallo"**:
sorgenti in `design/prototipo-a/`, da aprire con un server statico.

- Il prototipo copre ogni schermata e ogni interazione, su desktop, tablet e telefono, in tema chiaro e scuro (menu «Schermate e scenari» nella barra del prototipo).
- Ogni schermata del frontend replica esattamente la schermata corrispondente: layout, spaziature, colori, raggi, testi, stati vuoti, filtri, animazioni e comportamenti. Non inventare varianti.
- I token sono in `frontend/src/index.css` (`:root` e `.dark`); i componenti e il layout in `frontend/src/styles/glass.css` e `orbital.css`. Usa le classi del design (`card`, `item`, `list`, `badge`, `chip`, `seg`, `btn`…) e le utility semantiche (`bg-card-solid`, `text-muted`, `border-line`…), mai esadecimali sparsi nei componenti.
- Font: Inter (testo) e JetBrains Mono (versioni, numeri, codice). Icone: componente `Icon` (set del prototipo in `components/ui/iconSet.ts`).
- Logo: marchio 4 · "Sistema", componente `OrbitalMark` / `OrbitalTile`. Blu `#2346D6` (scuro `#3D5BF0`), satellite ambra `#F2B95B`.
- Breakpoint: telefono < 640 px (barra a capsula in basso), tablet 640–1023 (barra laterale a sole icone), desktop ≥ 1024 (hook `useLayout`, classi `lay-*` sulla radice `AppRoot`).
- Menu, finestre e fogli si montano dentro `.app` (`useOverlayContainer`), così ereditano gli stili del design.
- Accessibilità: target touch ≥ 44 px, contrasto ≥ 4.5:1, `aria-label` sui bottoni con sola icona, niente contorno blu di focus.
- Se una schermata del prototipo non copre un caso, chiedi prima di decidere.

---

## Ambiente

Tutto gira su **Docker Compose**. Non avviare mai processi PHP o Node sull'host.

- Servizi: `app` (php-fpm), `nginx` (http://localhost:8082), `mysql` (porta host 3307), `redis` (porta host 6380), `queue`, `scheduler`, `mailpit` (http://localhost:8026), `frontend` (Vite, http://localhost:5175).
- Il frontend chiama `/api`, che Vite inoltra a nginx dentro la rete Docker: niente CORS in sviluppo.
- Artisan: `docker compose exec app php artisan <comando>`.
- Composer: `docker compose exec app composer <comando>`.
- Pacchetti npm: modifica `frontend/package.json`, poi `docker compose restart frontend`.
- Test: `docker compose exec app php artisan test --parallel`.
- **Mai** `lsof -ti :PORT | xargs kill`: rompe il port forwarding dei container.

## Database

- **Mai `php artisan migrate:fresh`** né `migrate:fresh --seed`. Per nuove migrazioni: `php artisan migrate`.
- Seeder specifico: `php artisan db:seed --class=NomeSeeder`. Reset totale solo con conferma esplicita.

---

## Formattazione PHP

- **Un solo spazio** attorno a `=>`, `=`, `:`. Mai spazi multipli per allineare colonne.
- Blocchi `use` ordinati per lunghezza crescente; a parità di lunghezza in ordine alfabetico.
- PHPDoc su **tutto** (classi, interfacce, enum, trait, metodi), descrizioni in italiano, riga vuota tra descrizione e `@param` e tra `@param` e `@return`, `@return void` se void, costruttori semplici `/** Crea una nuova istanza. */`.
- PHP 8.4: `protected function casts(): array` (mai la proprietà `$casts`), `@property` sui Model per i cast.

## Localizzazione

- **Mai stringhe hardcoded** in controller, handler, validator, middleware, FormRequest, eccezioni o Enum: usa `trans()`, **mai `__()`**.
- File in `backend/lang/{it,en}/`: aggiorna sempre entrambe le lingue.
- Frontend: testi in `frontend/src/locales/{it,en}.ts` tramite `useTranslation()`; l'italiano è la lingua del design.

---

## Architettura CQRS

```
app/CQRS/Domains/{Domain}/
├── Commands/{Operazione}/{Op}Command.php · {Op}CommandHandler.php · {Op}CommandValidator.php (opt-in)
└── Queries/{Nome}/{Nome}Query.php · {Nome}QueryHandler.php · {Nome}QueryValidator.php (opt-in)
```

- Controller in `app/Http/Controllers/Api/V1/{Domain}/`, FormRequest in `app/Http/Requests/Api/V1/{Domain}/`, Resource in `app/Http/Resources/Api/V1/{Domain}/`, eccezioni in `app/Exceptions/{Domain}/`, DTO in `app/Data/{Domain}/`.
- Pipeline (config `config/cqrs.php`): Command `Logging → Validation → Transaction → Handler`; Query `Logging → Validation → Handler`.
- `LoggingBehavior` (`app/CQRS/Infrastructure/Pipeline/Behaviors/`) scrive una riga JSON per operazione sul canale di log. `#[Sensitive]` censura una property (token GitHub, chiavi private, segreti webhook); `#[DoNotLog]` esclude l'operazione (health check, sincronizzazioni schedulate ad alta frequenza). Gli errori del database sono registrati con l'SQL e i segnaposto, senza i valori della query.
- Controller: nessuna DI di handler, sempre `$request->validated()`, sempre facade `CommandBus` / `QueryBus` di `TheCorps\LaravelCqrs\Facades`.
- **FormRequest** = solo validazione HTTP (presenza, tipo, formato, limiti, enum fissi), **mai query DB**. **CommandValidator** = solo regole di dominio (unicità, transizioni di stato, vincoli tra aggregati).
- Le chiamate all'API GitHub vivono in servizi dedicati sotto `app/Support/GitHub/`, mai nei controller.

## API Response

Trait `ApiResponse`: `success()` 200, `created()` 201, `error()` 4xx, `noContent()` 204. Formato `{ success, message, data }`.
Codici HTTP sempre con le costanti di `Symfony\Component\HttpFoundation\Response`, mai numeri.

## Costanti

Mai magic number o stringhe di dominio: usa Enum in `app/Enums/` e costanti in `app/Support/` (es. `BusinessRules`, `Pagination`).

## Analisi statica

PHPStan livello 5 (`backend/phpstan.neon`) e Deptrac (`backend/deptrac.yaml`) devono passare con 0 errori prima di considerare finito il lavoro backend.

---

## Workflow per ogni fase

1. **PHPDoc** su tutti i nuovi file e metodi.
2. **Test Pest** (happy path, 401, 403, 422, casi limite) prima del frontend.
3. **Backend completo → pausa**: migration, model, CQRS, controller, resource, FormRequest e test pronti, PHPStan e Deptrac verdi. Fermati e chiedi revisione; non passare al frontend senza conferma.
4. **Frontend** solo dopo approvazione, fedele al canvas.
5. **README** aggiornato con endpoint e conteggio test.

## Frontend

- Dropdown sempre con `@radix-ui/react-dropdown-menu`, anche dentro un Dialog Radix; multi-select con `onSelect={(e) => e.preventDefault()}`.
- Dati remoti con TanStack Query, client HTTP in `src/api/`, tipi in `src/types/`.
- Tema chiaro/scuro/sistema in `src/stores/theme.ts` (classe `.dark` su `<html>`).
