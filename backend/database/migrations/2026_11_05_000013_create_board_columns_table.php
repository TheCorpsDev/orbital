<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Colonne personalizzabili della board: quelle generali (repository_id nullo), ereditate
 * da tutti i progetti, e quelle proprie di un progetto. I task esistenti finiscono nella
 * colonna generale con lo stesso significato del loro stato.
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
        Schema::create('board_columns', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('repository_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('name', 60);
            $table->string('category', 16);
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();

            $table->index(['repository_id', 'position']);
        });

        Schema::table('tasks', function (Blueprint $table): void {
            $table->foreignId('board_column_id')->nullable()->after('status')->constrained()->nullOnDelete();
        });

        Schema::table('repositories', function (Blueprint $table): void {
            $table->string('board_name', 60)->nullable()->after('archived_in_orbital_at');
        });

        $now = now();
        foreach ([['Da fare', 'todo'], ['In corso', 'in_progress'], ['In revisione', 'review'], ['Fatto', 'done']] as $position => [$name, $category]) {
            $id = DB::table('board_columns')->insertGetId([
                'repository_id' => null, 'name' => $name, 'category' => $category, 'position' => $position,
                'created_at' => $now, 'updated_at' => $now,
            ]);
            DB::table('tasks')->where('status', $category)->update(['board_column_id' => $id]);
        }
    }

    /**
     * Annulla la migrazione.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::table('repositories', function (Blueprint $table): void {
            $table->dropColumn('board_name');
        });
        Schema::table('tasks', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('board_column_id');
        });
        Schema::dropIfExists('board_columns');
    }
};
