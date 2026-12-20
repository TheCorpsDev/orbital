<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Aggiunge agli utenti l'identità GitHub usata per il login e lo stato del primo avvio.
 * Email e password diventano facoltative: l'accesso principale è con GitHub.
 */
return new class extends Migration
{
    /**
     * Esegue la migrazione.
     *
     * @return void
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('email')->nullable()->change();
            $table->string('password')->nullable()->change();
            $table->unsignedBigInteger('github_id')->nullable()->unique()->after('id');
            $table->string('github_login')->nullable()->unique()->after('github_id');
            $table->string('avatar_url')->nullable()->after('email');
            $table->timestamp('onboarded_at')->nullable()->after('remember_token');
        });
    }

    /**
     * Annulla la migrazione.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['github_id', 'github_login', 'avatar_url', 'onboarded_at']);
        });
    }
};
