<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Crea gli insiemi di progetti e la tabella pivot con i repository.
 * Un repository può appartenere a più insiemi.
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
        Schema::create('groups', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('color');
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::create('group_repository', function (Blueprint $table) {
            $table->foreignId('group_id')->constrained()->cascadeOnDelete();
            $table->foreignId('repository_id')->constrained()->cascadeOnDelete();
            $table->primary(['group_id', 'repository_id']);
        });
    }

    /**
     * Annulla la migrazione.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::dropIfExists('group_repository');
        Schema::dropIfExists('groups');
    }
};
