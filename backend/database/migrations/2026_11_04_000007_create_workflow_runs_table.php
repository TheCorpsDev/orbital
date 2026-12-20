<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Esecuzioni dei workflow GitHub Actions.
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
        Schema::create('workflow_runs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('repository_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('github_id')->unique();
            $table->unsignedBigInteger('workflow_id')->nullable();
            $table->string('workflow_name');
            $table->string('workflow_path')->nullable();
            $table->unsignedInteger('run_number');
            $table->unsignedInteger('run_attempt')->default(1);
            $table->string('event', 32);
            $table->string('status', 16)->index();
            $table->string('conclusion', 16)->nullable()->index();
            $table->string('head_branch')->nullable();
            $table->string('head_sha', 64);
            $table->string('display_title', 512);
            $table->string('actor_login')->nullable();
            $table->string('html_url');
            $table->unsignedInteger('pull_request_number')->nullable();
            $table->timestamp('run_started_at')->nullable()->index();
            $table->timestamp('github_updated_at')->nullable();
            $table->unsignedInteger('duration_seconds')->nullable();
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
        Schema::dropIfExists('workflow_runs');
    }
};
