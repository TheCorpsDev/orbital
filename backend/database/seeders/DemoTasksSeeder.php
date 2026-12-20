<?php

namespace Database\Seeders;

use App\Models\Task;
use App\Models\Issue;
use App\Models\Project;
use App\Enums\TaskPriority;
use App\Models\BoardColumn;
use App\Models\PullRequest;
use App\Support\Tasks\Boards;
use Illuminate\Database\Seeder;

/**
 * Aggiunge 20 task dimostrativi per ogni progetto seguito, distribuiti tra le colonne
 * della sua board (generali o proprie). Non cancella nulla: si può eseguire più volte
 * (php artisan db:seed --class=DemoTasksSeeder).
 */
class DemoTasksSeeder extends Seeder
{
    /** Task per progetto. */
    private const int PER_PROJECT = 20;

    /** Titoli di esempio. */
    private const array TITLES = [
        'Aggiornare le dipendenze di sviluppo', 'Sistemare il layout su mobile', 'Aggiungere i test della registrazione',
        'Migliorare i messaggi di errore', 'Cache delle query più lente', 'Rivedere i permessi degli utenti',
        'Esportazione CSV dei report', 'Dark mode nella pagina profilo', 'Ridurre il peso delle immagini',
        'Documentare le API pubbliche', 'Log strutturati in JSON', 'Backup automatico del database',
        'Paginazione degli elenchi', 'Ricerca full-text nei contenuti', 'Notifiche email di benvenuto',
        'Rate limit sugli endpoint di login', 'Rinomina delle variabili di ambiente', 'Pulizia dei file non usati',
        'Health check per il monitor', 'Migrazione a PHP 8.4', 'Validazione lato client dei form',
        'Accessibilità dei pulsanti con icona', 'Traduzioni inglesi mancanti', 'Refactoring del servizio pagamenti',
        'Dashboard delle metriche', 'Correggere il fuso orario delle date', 'Upload dei file con anteprima',
        'Ottimizzare la build del frontend', 'Gestione delle sessioni scadute', 'Seed dei dati di prova',
    ];

    /** Voci di checklist di esempio. */
    private const array CHECKLIST = ['Analisi', 'Implementazione', 'Test', 'Revisione', 'Rilascio'];

    /**
     * Popola il database.
     *
     * @return void
     */
    public function run(): void
    {
        $priorities = TaskPriority::cases();

        foreach (Project::visible()->with('repositories:id,project_id')->get() as $project) {
            $columns = Boards::columns($project->id)->values();
            $repositoryIds = $project->repositories->pluck('id')->all();
            $prs = PullRequest::query()->whereIn('repository_id', $repositoryIds)->pluck('id')->all();
            $issues = Issue::query()->whereIn('repository_id', $repositoryIds)->pluck('id')->all();

            for ($i = 0; $i < self::PER_PROJECT; $i++) {
                /** @var BoardColumn $column */
                $column = $columns[$i % $columns->count()];
                $done = $column->category->isCompleted();

                $task = Task::create([
                    'project_id' => $project->id,
                    'board_column_id' => $column->id,
                    'status' => $column->category,
                    'title' => self::TITLES[($i + $project->id * 7) % count(self::TITLES)],
                    'description' => $i % 3 === 0 ? 'Task di esempio creato da DemoTasksSeeder.' : null,
                    'priority' => $priorities[($i + $project->id) % count($priorities)],
                    'position' => (int) Task::query()->where('board_column_id', $column->id)->max('position') + 1,
                    'pull_request_id' => $i % 7 === 0 && $prs !== [] ? $prs[$i % count($prs)] : null,
                    'issue_id' => $i % 7 === 3 && $issues !== [] ? $issues[$i % count($issues)] : null,
                    'completed_at' => $done ? now()->subDays($i % 5) : null,
                ]);

                if ($i % 4 === 0) {
                    $steps = array_slice(self::CHECKLIST, 0, 3 + $i % 3);
                    foreach ($steps as $position => $text) {
                        $task->checklist()->create(['text' => $text, 'position' => $position, 'done' => $done || $position < $i % 3]);
                    }
                }
            }
        }
    }
}
