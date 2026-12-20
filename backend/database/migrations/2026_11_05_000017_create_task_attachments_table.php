<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Allegati dei task (foto, PDF, documenti) salvati sul disco privato.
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
        Schema::create('task_attachments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('task_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('path');
            $table->string('mime', 128);
            $table->unsignedInteger('size');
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
        Schema::dropIfExists('task_attachments');
    }
};
