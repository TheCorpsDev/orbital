<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Tipo del task (fix o feature); i task esistenti diventano fix.
     *
     * @return void
     */
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table): void {
            $table->string('type', 16)->default('fix')->after('priority');
        });
    }

    /**
     * Toglie il tipo.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::table('tasks', fn (Blueprint $table) => $table->dropColumn('type'));
    }
};
