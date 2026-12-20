<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Issue dei repository seguiti (le pull request sono escluse).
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
        Schema::create('issues', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('repository_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('github_id')->unique();
            $table->unsignedInteger('number');
            $table->string('title', 512);
            $table->text('body')->nullable();
            $table->string('state', 16)->index();
            $table->string('author_login')->nullable();
            $table->json('labels')->nullable();
            $table->unsignedInteger('comments_count')->default(0);
            $table->string('html_url');
            $table->timestamp('opened_at')->nullable();
            $table->timestamp('github_updated_at')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();

            $table->unique(['repository_id', 'number']);
        });
    }

    /**
     * Annulla la migrazione.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::dropIfExists('issues');
    }
};
