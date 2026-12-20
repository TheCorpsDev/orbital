<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Registra il repository di origine del branch della PR (per distinguere le PR da fork).
     *
     * @return void
     */
    public function up(): void
    {
        Schema::table('pull_requests', function (Blueprint $table): void {
            $table->string('head_repo')->nullable()->after('head_ref');
        });
    }

    /**
     * Annulla la migrazione.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::table('pull_requests', function (Blueprint $table): void {
            $table->dropColumn('head_repo');
        });
    }
};
