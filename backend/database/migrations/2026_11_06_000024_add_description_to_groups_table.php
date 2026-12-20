<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Descrizione facoltativa del tag, visibile solo nella gestione dei tag.
     *
     * @return void
     */
    public function up(): void
    {
        Schema::table('groups', function (Blueprint $table): void {
            $table->string('description', 200)->nullable()->after('color');
        });
    }

    /**
     * Toglie la descrizione.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::table('groups', fn (Blueprint $table) => $table->dropColumn('description'));
    }
};
