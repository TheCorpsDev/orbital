<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Impostazioni del progetto (scheda Impostazioni del Dettaglio progetto) e dati
 * aggiuntivi letti durante la sincronizzazione.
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
        Schema::table('repositories', function (Blueprint $table): void {
            $table->string('latest_release_tag')->nullable()->after('pushed_at');
            $table->unsignedInteger('security_alerts_count')->nullable()->after('latest_release_tag');
            $table->timestamp('activity_synced_at')->nullable()->after('security_alerts_count');
            $table->boolean('auto_merge')->default(false)->after('is_followed');
            $table->boolean('telegram_alerts')->default(true)->after('auto_merge');
            $table->boolean('group_dependabot')->default(false)->after('telegram_alerts');
            $table->boolean('follow_deploy')->default(true)->after('group_dependabot');
            $table->string('merge_method', 16)->default('squash')->after('follow_deploy');
            $table->string('deploy_workflow')->nullable()->after('merge_method');
            $table->timestamp('archived_in_orbital_at')->nullable()->after('deploy_workflow');
        });
    }

    /**
     * Annulla la migrazione.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::table('repositories', function (Blueprint $table): void {
            $table->dropColumn([
                'latest_release_tag', 'security_alerts_count', 'activity_synced_at', 'auto_merge', 'telegram_alerts',
                'group_dependabot', 'follow_deploy', 'merge_method', 'deploy_workflow', 'archived_in_orbital_at',
            ]);
        });
    }
};
