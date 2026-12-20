<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Crea la tabella dei repository accessibili tramite la GitHub App.
 * Solo quelli con is_followed = true compaiono in Panoramica e negli altri elenchi.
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
        Schema::create('repositories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('github_installation_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('github_id')->unique();
            $table->string('owner');
            $table->string('name');
            $table->string('full_name')->unique();
            $table->text('description')->nullable();
            $table->boolean('is_private')->default(false);
            $table->boolean('is_archived')->default(false);
            $table->string('language')->nullable();
            $table->string('default_branch');
            $table->string('html_url');
            $table->timestamp('pushed_at')->nullable();
            $table->boolean('is_followed')->default(false)->index();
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
        Schema::dropIfExists('repositories');
    }
};
