<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Crea la tabella delle installazioni della GitHub App (un account utente o un'organizzazione).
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
        Schema::create('github_installations', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('github_id')->unique();
            $table->string('account_login');
            $table->string('account_type');
            $table->string('account_avatar_url')->nullable();
            $table->string('repository_selection');
            $table->timestamp('suspended_at')->nullable();
            $table->timestamp('repositories_synced_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Annulla la migrazione.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::dropIfExists('github_installations');
    }
};
