<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Area generica «Idee e attività»: la board dei task che non appartengono a un progetto. Non si elimina.
     *
     * @return void
     */
    public function up(): void
    {
        Schema::table('areas', function (Blueprint $table): void {
            $table->boolean('is_default')->default(false)->after('position');
        });

        DB::table('areas')->insert([
            'name' => 'Idee e attività',
            'color' => 'teal',
            'position' => 0,
            'is_default' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Toglie l'area generica (con i suoi task) e il campo.
     *
     * @return void
     */
    public function down(): void
    {
        DB::table('areas')->where('is_default', true)->delete();

        Schema::table('areas', fn (Blueprint $table) => $table->dropColumn('is_default'));
    }
};
