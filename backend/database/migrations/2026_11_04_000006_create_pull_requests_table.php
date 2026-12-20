<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Pull request sincronizzate da GitHub, con i dati Dependabot estratti dal titolo.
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
        Schema::create('pull_requests', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('repository_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('github_id')->unique();
            $table->unsignedInteger('number');
            $table->string('title', 512);
            $table->text('body')->nullable();
            $table->string('author_login')->nullable();
            $table->boolean('is_dependabot')->default(false)->index();
            $table->boolean('is_draft')->default(false);
            $table->string('state', 16)->index();
            $table->string('head_ref');
            $table->string('head_sha', 64);
            $table->string('base_ref');
            $table->string('html_url');
            $table->string('dependency_name')->nullable();
            $table->string('dependency_from', 64)->nullable();
            $table->string('dependency_to', 64)->nullable();
            $table->string('update_type', 16)->nullable();
            $table->string('ecosystem', 32)->nullable();
            $table->string('ci_status', 16)->default('none');
            $table->string('mergeable_state', 32)->nullable();
            $table->unsignedInteger('additions')->nullable();
            $table->unsignedInteger('deletions')->nullable();
            $table->unsignedInteger('changed_files')->nullable();
            $table->unsignedInteger('comments_count')->default(0);
            $table->json('labels')->nullable();
            $table->boolean('auto_merge_enabled')->default(false);
            $table->timestamp('opened_at')->nullable();
            $table->timestamp('github_updated_at')->nullable();
            $table->timestamp('merged_at')->nullable();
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
        Schema::dropIfExists('pull_requests');
    }
};
