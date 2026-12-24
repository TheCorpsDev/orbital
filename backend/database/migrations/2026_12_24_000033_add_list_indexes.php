<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Indici per le letture più frequenti: ultime esecuzioni di un repository e di ogni workflow su un branch,
     * conteggi delle PR e delle issue aperte per repository, uptime calcolato leggendo solo l'indice.
     *
     * @return void
     */
    public function up(): void
    {
        Schema::table('workflow_runs', function (Blueprint $table): void {
            // Il branch viene prima: con due indici che cominciano per repository_id MySQL può scegliere quello
            // sbagliato e riordinare tutte le esecuzioni per leggere solo le ultime.
            $table->index(['head_branch', 'repository_id', 'workflow_name', 'run_started_at'], 'workflow_runs_latest_index');
            $table->index(['repository_id', 'run_started_at']);
        });

        Schema::table('pull_requests', function (Blueprint $table): void {
            $table->index(['repository_id', 'state']);
        });

        Schema::table('issues', function (Blueprint $table): void {
            $table->index(['repository_id', 'state']);
        });

        // Il nuovo indice comincia con le stesse colonne del vecchio, che diventa superfluo. L'id prima dello stato
        // lo tiene ordinato anche per la lettura degli ultimi controlli (checked_at, id).
        Schema::table('uptime_heartbeats', function (Blueprint $table): void {
            $table->index(['uptime_monitor_id', 'checked_at', 'id', 'status'], 'uptime_heartbeats_stats_index');
        });
        Schema::table('uptime_heartbeats', function (Blueprint $table): void {
            $table->dropIndex(['uptime_monitor_id', 'checked_at']);
        });
    }

    /**
     * Ripristina gli indici precedenti.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::table('uptime_heartbeats', function (Blueprint $table): void {
            $table->index(['uptime_monitor_id', 'checked_at']);
        });
        Schema::table('uptime_heartbeats', function (Blueprint $table): void {
            $table->dropIndex('uptime_heartbeats_stats_index');
        });

        Schema::table('issues', function (Blueprint $table): void {
            $table->dropIndex(['repository_id', 'state']);
        });

        Schema::table('pull_requests', function (Blueprint $table): void {
            $table->dropIndex(['repository_id', 'state']);
        });

        // MySQL elimina l'indice implicito della chiave esterna quando ne trova uno più ampio: va rimesso prima di togliere questo.
        if (! Schema::hasIndex('workflow_runs', 'workflow_runs_repository_id_foreign')) {
            Schema::table('workflow_runs', function (Blueprint $table): void {
                $table->index('repository_id', 'workflow_runs_repository_id_foreign');
            });
        }
        Schema::table('workflow_runs', function (Blueprint $table): void {
            $table->dropIndex('workflow_runs_latest_index');
            $table->dropIndex(['repository_id', 'run_started_at']);
        });
    }
};
