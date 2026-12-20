<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Intelligenza artificiale: impostazioni per utente (chiave Groq cifrata) e bozze di task dettate su Telegram.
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
        Schema::create('ai_settings', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->text('groq_api_key')->nullable();
            $table->string('groq_key_last4', 4)->nullable();
            $table->timestamp('groq_key_verified_at')->nullable();
            $table->boolean('voice_enabled')->default(true);
            $table->boolean('voice_in_app')->default(true);
            $table->boolean('voice_in_telegram')->default(true);
            $table->string('voice_language', 5)->default('it');
            $table->timestamps();
        });

        Schema::create('task_drafts', function (Blueprint $table): void {
            $table->ulid('id')->primary();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('source', 16);
            $table->string('status', 16)->index();
            $table->text('transcript');
            $table->json('payload');
            $table->foreignId('task_id')->nullable()->constrained()->nullOnDelete();
            $table->string('telegram_chat_id', 32)->nullable();
            $table->unsignedBigInteger('telegram_message_id')->nullable();
            $table->timestamp('expires_at');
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
        Schema::dropIfExists('task_drafts');
        Schema::dropIfExists('ai_settings');
    }
};
