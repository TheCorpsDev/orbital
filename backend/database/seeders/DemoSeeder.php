<?php

namespace Database\Seeders;

use App\Models\Task;
use App\Models\User;
use App\Models\Group;
use App\Models\Issue;
use App\Enums\CiStatus;
use App\Enums\TaskType;
use App\Models\Project;
use App\Enums\TaskStatus;
use App\Enums\UpdateType;
use App\Models\Repository;
use App\Enums\TaskPriority;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use App\Models\RepositoryRole;
use Illuminate\Database\Seeder;
use App\Enums\NotificationEvent;
use App\Models\InboxNotification;
use App\Models\GitHubInstallation;
use App\Support\Projects\Projects;

/**
 * Dati dimostrativi per provare l'interfaccia in locale senza GitHub
 * (php artisan db:seed --class=DemoSeeder, anche più volte: i dati demo vengono ricreati).
 * Accesso: demo@orbital.test / demo-password.
 */
class DemoSeeder extends Seeder
{
    /**
     * Popola il database.
     *
     * @return void
     */
    public function run(): void
    {
        // Account e dati di prova hanno credenziali note: mai in produzione.
        if (app()->isProduction()) {
            throw new \RuntimeException(trans('common.seeder_forbidden'));
        }

        // Rieseguibile: toglie i dati demo precedenti (PR, esecuzioni, issue e task seguono per cascata).
        Repository::query()->where('full_name', 'like', 'thecorps/%')->orWhere('full_name', 'like', 'TheCorpsDev/%')->delete();
        Project::query()->whereDoesntHave('repositories')->get()->each(fn (Project $project) => Projects::destroy($project));
        InboxNotification::query()->delete();

        User::updateOrCreate(['email' => 'demo@orbital.test'], [
            'name' => 'thecorps', 'github_login' => 'thecorps', 'github_id' => 1, 'password' => 'demo-password', 'onboarded_at' => now(),
        ]);

        $groups = collect([['Personali', 'blue'], ['Clienti', 'violet'], ['Open source', 'green'], ['Infrastruttura', 'orange']])
            ->mapWithKeys(fn ($g, $i) => [$g[0] => Group::updateOrCreate(['name' => $g[0]], ['color' => $g[1], 'position' => $i])]);

        $installation = GitHubInstallation::firstOrCreate(['github_id' => 1000], GitHubInstallation::factory()->make(['account_login' => 'TheCorpsDev'])->toArray());

        // Copia finta dei repository dell'account (solo nome, descrizione, linguaggio, visibilità): niente è clonato da GitHub.
        // [privato, linguaggio, descrizione, fork]
        $catalogue = [
            'orbital' => [true, 'PHP', null],
            'whoami-cms' => [false, 'TypeScript', 'A personal developer portfolio you edit from a hidden admin panel. Italian and English site, one SQLite file, installable PWA. Laravel + React.'],
            'worth-split' => [false, 'TypeScript', 'Personal, installable web app (PWA) that splits your net worth into buckets: balances, transfers, planned expenses and trends.'],
            'hubshop' => [true, 'PHP', null],
            'waymark' => [true, 'PHP', null],
            'deploy-telegram-notifier' => [false, 'Go', 'Small static Go CLI that turns Docker Compose updater events into Telegram deploy notifications: one message per release, health check included, failures reported instantly.'],
            'pricewatch' => [true, 'TypeScript', null],
            'worth-split-deploy' => [true, 'Shell', null],
            'whoami-cms-deploy' => [true, 'PHP', null],
            'TheCorpsDev' => [false, null, null],
            'infra-logs' => [true, 'Shell', null],
            'spectator' => [false, 'PHP', 'OpenAPI testing for PHP', true],
            'tradeline' => [true, 'TypeScript', null],
            'night-circus' => [true, 'TypeScript', null],
            'laravel-cqrs' => [false, 'PHP', 'Lightweight CQRS pipeline infrastructure for Laravel applications, built on PHP 8 attributes.'],
            'CryptoRealTimeStreamingDashboard' => [false, 'Python', 'Pipeline di analisi in tempo reale con Kafka, Spark & ML. Dati live da Bybit, archiviati in Elasticsearch e visualizzati con Kibana.'],
            'PaddleCenterApp' => [false, 'Kotlin', 'Un\'applicazione mobile sviluppata come progetto per l\'esame di Programmazione Mobile. L\'obiettivo principale è semplificare la gestione delle prenotazioni di campi e lezioni private per ce…'],
            'CalcolatoreArrustuta' => [false, 'C++', 'A little personal project for fun'],
        ];
        $make = fn (string $name, bool $followed, array $extra = []) => Repository::updateOrCreate(['full_name' => "TheCorpsDev/{$name}"], Repository::factory()->make([
            'github_installation_id' => $installation->id, 'owner' => 'TheCorpsDev', 'name' => $name, 'full_name' => "TheCorpsDev/{$name}",
            'description' => $catalogue[$name][2], 'is_private' => $catalogue[$name][0], 'language' => $catalogue[$name][1],
            'is_followed' => $followed, 'html_url' => "https://github.com/TheCorpsDev/{$name}", 'is_archived' => false,
            'activity_synced_at' => $followed ? now()->subMinutes(2) : null,
            ...$extra,
        ])->toArray());

        // [nome, insieme, cronologia delle esecuzioni, aggiornamenti Dependabot]
        $projects = [
            ['hubshop', 'Clienti', 'ooooofoooooo', [['laravel/framework', '11.31', '11.34', 'composer'], ['axios', '1.7.7', '1.7.9', 'npm'], ['tailwindcss', '3.4.14', '4.0.0', 'npm', 'failure']]],
            ['whoami-cms', 'Open source', 'oooooooooffo', [['eslint', '8.57.0', '9.14.0', 'npm'], ['vite', '5.4.10', '5.4.11', 'npm']]],
            ['orbital', 'Personali', 'ssoooooooooo', [['vite', '5.4.10', '5.4.11', 'npm'], ['@vitejs/plugin-react', '4.3.3', '4.3.4', 'npm']]],
            ['worth-split', 'Open source', 'oooofoooooor', [['typescript', '5.6.2', '5.6.3', 'npm', 'pending']]],
            ['infra-logs', 'Infrastruttura', 'sssooooooooo', [['actions/checkout', 'v3', 'v4', 'actions']]],
            ['waymark', 'Personali', 'ooooooooooff', []],
        ];

        foreach ($projects as $index => [$name, $group, $history, $updates]) {
            $repo = $make($name, true, ['latest_release_tag' => 'v2.' . $index . '.1']);
            $repo->project?->groups()->sync([$groups[$group]->id]);

            foreach (str_split($history) as $i => $o) {
                WorkflowRun::factory()->for($repo)->create([
                    'workflow_name' => $i % 3 === 0 ? 'deploy.yml' : 'tests.yml',
                    'status' => $o === 'r' ? 'in_progress' : 'completed',
                    'conclusion' => ['o' => 'success', 'f' => 'failure', 's' => 'skipped', 'r' => null][$o],
                    'run_started_at' => now()->subHours(12 - $i),
                    'display_title' => ['Merge #138 · fix orari corsi', 'Bump axios', 'aggiorna editor dei blocchi', 'Backup notturno database'][$i % 4],
                ]);
            }

            foreach ($updates as $n => $u) {
                PullRequest::factory()->for($repo)->dependabot(UpdateType::between($u[1], $u[2]), CiStatus::from($u[4] ?? 'success'))->create([
                    'number' => 140 + $n, 'title' => "Bump {$u[0]} from {$u[1]} to {$u[2]}", 'dependency_name' => $u[0],
                    'dependency_from' => $u[1], 'dependency_to' => $u[2], 'ecosystem' => $u[3], 'opened_at' => now()->subHours(2 + $n * 7),
                    'additions' => 48, 'deletions' => 48, 'changed_files' => 2, 'mergeable_state' => 'clean',
                ]);
            }

            Issue::factory()->for($repo)->count($index % 3 + 1)->create();
        }

        // worth-split ha anche il repository privato di deploy: stesso progetto, ruolo Deploy.
        $worthSplit = Repository::where('name', 'worth-split')->firstOrFail();
        $ops = $make('worth-split-deploy', true, ['project_id' => $worthSplit->project_id, 'project_role_id' => RepositoryRole::query()->where('name', 'Deploy')->value('id')]);
        foreach (['o', 'o', 'f', 'o'] as $i => $o) {
            WorkflowRun::factory()->for($ops)->create([
                'workflow_name' => 'deploy.yml', 'status' => 'completed', 'conclusion' => $o === 'o' ? 'success' : 'failure',
                'run_started_at' => now()->subHours(10 - $i * 2), 'display_title' => 'Deploy in produzione',
            ]);
        }

        // Tutti gli altri repository dell'account: da seguire o ignorare a piacere (nessuna attività sincronizzata).
        foreach (array_keys($catalogue) as $name) {
            if (! Repository::where('full_name', "TheCorpsDev/{$name}")->exists()) {
                $make($name, false);
            }
        }

        $hubshop = Repository::where('name', 'hubshop')->first()?->project;
        $tailwind = PullRequest::where('dependency_name', 'tailwindcss')->first();
        Task::factory()->for($hubshop)->create(['title' => 'Aggiornare Tailwind a v4 a mano', 'priority' => TaskPriority::High, 'pull_request_id' => $tailwind?->id])
            ->checklist()->createMany([['text' => 'Leggere la guida di migrazione a v4', 'done' => true], ['text' => 'Sistemare le classi rimosse', 'position' => 1]]);
        Task::factory()->for($hubshop)->create(['title' => 'Email di promemoria con Resend', 'status' => TaskStatus::InProgress]);
        Task::factory()->for(Repository::where('name', 'whoami-cms')->first()?->project)->create(['title' => 'Riparare tests.yml su main', 'status' => TaskStatus::InProgress, 'priority' => TaskPriority::High]);
        Task::factory()->for(Repository::where('name', 'infra-logs')->first()?->project)->create(['title' => 'Dashboard log condivisi', 'status' => TaskStatus::Done, 'completed_at' => now()]);
        $orbital = Repository::where('name', 'orbital')->first()?->project;
        Task::factory()->for($orbital)->create(['title' => 'Notifiche push sul telefono', 'status' => TaskStatus::Review, 'type' => TaskType::Feature])
            ->checklist()->createMany([['text' => 'Generare le chiavi VAPID', 'done' => true], ['text' => 'Provare su iPhone e Android', 'position' => 1]]);
        Task::factory()->for($orbital)->create(['title' => 'Filtri salvati nella board', 'type' => TaskType::Feature, 'priority' => TaskPriority::Low]);
        Task::factory()->for(Repository::where('name', 'worth-split')->first()?->project)->create(['title' => 'Esportare le spese in CSV', 'status' => TaskStatus::InProgress, 'type' => TaskType::Feature]);
        Task::factory()->for(Repository::where('name', 'waymark')->first()?->project)->create(['title' => 'Rinnovare il certificato del dominio', 'priority' => TaskPriority::High]);

        InboxNotification::create(['type' => 'ci', 'event' => NotificationEvent::CiFailedMain, 'title' => 'tests.yml fallita su main', 'repository_id' => Repository::where('name', 'whoami-cms')->value('id'), 'url' => '/actions', 'channels' => ['telegram']]);
        InboxNotification::create(['type' => 'major', 'event' => NotificationEvent::NewMajor, 'title' => 'Major da valutare: eslint 8.57 → 9.14', 'repository_id' => Repository::where('name', 'whoami-cms')->value('id'), 'url' => '/dependabot', 'channels' => []]);
    }
}
