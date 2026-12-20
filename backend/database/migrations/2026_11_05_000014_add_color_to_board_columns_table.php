<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Colore della colonna (gli stessi degli insiemi); nullo = colore del significato.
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
        Schema::table('board_columns', function (Blueprint $table): void {
            $table->string('color', 16)->nullable()->after('category');
        });
    }

    /**
     * Annulla la migrazione.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::table('board_columns', function (Blueprint $table): void {
            $table->dropColumn('color');
        });
    }
};
