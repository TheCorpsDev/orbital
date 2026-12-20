<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Aspetto delle etichette: i tag hanno un'icona, i ruoli dei repository hanno colore, icona e descrizione.
     * I quattro ruoli predefiniti ricevono colore e icona del design.
     *
     * @return void
     */
    public function up(): void
    {
        Schema::table('groups', function (Blueprint $table): void {
            $table->string('icon', 24)->default('tag')->after('color');
        });

        Schema::table('repository_roles', function (Blueprint $table): void {
            $table->string('color', 16)->default('gray')->after('name');
            $table->string('icon', 24)->default('layers')->after('color');
            $table->string('description', 200)->nullable()->after('icon');
        });

        foreach ([
            'Codice' => ['blue', 'terminal', 'Il repository principale del progetto'],
            'Deploy' => ['orange', 'rocket', 'Script e configurazione di rilascio'],
            'Documentazione' => ['violet', 'copy', 'Sito o wiki della documentazione'],
        ] as $name => [$color, $icon, $description]) {
            DB::table('repository_roles')->where('name', $name)->update(['color' => $color, 'icon' => $icon, 'description' => $description]);
        }
    }

    /**
     * Toglie colore, icona e descrizione.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::table('repository_roles', fn (Blueprint $table) => $table->dropColumn(['color', 'icon', 'description']));
        Schema::table('groups', fn (Blueprint $table) => $table->dropColumn('icon'));
    }
};
