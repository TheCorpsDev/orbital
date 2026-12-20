<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Toglie scadenze e promemoria dei task, con le voci di attività e gli avvisi collegati.
 */
return new class extends Migration
{
    /**
     * Applica la migrazione.
     *
     * @return void
     */
    public function up(): void
    {
        DB::table('task_activities')->where('type', 'due_changed')->delete();
        DB::table('inbox_notifications')->where('event', 'task_due')->delete();

        Schema::table('tasks', function (Blueprint $table): void {
            $table->dropIndex(['due_date']);
            $table->dropColumn(['due_date', 'telegram_reminder', 'reminded_at']);
        });
    }

    /**
     * Annulla la migrazione (le date tolte non tornano).
     *
     * @return void
     */
    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table): void {
            $table->date('due_date')->nullable()->index()->after('priority');
            $table->boolean('telegram_reminder')->default(true)->after('issue_id');
            $table->timestamp('reminded_at')->nullable()->after('telegram_reminder');
        });
    }
};
