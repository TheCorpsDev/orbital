<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Aree (board senza repository, es. VPS) e gruppi di task creati per più progetti.
 * Un task appartiene a un progetto oppure a un'area: il progetto diventa facoltativo.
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
        Schema::create('areas', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 60);
            $table->string('color', 16)->nullable();
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::create('task_groups', function (Blueprint $table): void {
            $table->id();
            $table->timestamps();
        });

        Schema::table('board_columns', function (Blueprint $table): void {
            $table->foreignId('area_id')->nullable()->after('repository_id')->constrained()->cascadeOnDelete();
        });

        Schema::table('tasks', function (Blueprint $table): void {
            $table->foreignId('repository_id')->nullable()->change();
            $table->foreignId('area_id')->nullable()->after('repository_id')->constrained()->cascadeOnDelete();
            $table->foreignId('task_group_id')->nullable()->after('area_id')->constrained()->nullOnDelete();
        });
    }

    /**
     * Annulla la migrazione (i task delle aree vengono eliminati).
     *
     * @return void
     */
    public function down(): void
    {
        DB::table('tasks')->whereNull('repository_id')->delete();

        Schema::table('tasks', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('task_group_id');
            $table->dropConstrainedForeignId('area_id');
            $table->foreignId('repository_id')->nullable(false)->change();
        });

        Schema::table('board_columns', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('area_id');
        });

        Schema::dropIfExists('task_groups');
        Schema::dropIfExists('areas');
    }
};
