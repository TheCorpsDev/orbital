<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Chiavi con cui gli agenti (Claude Code, Codex…) si collegano al server MCP di Orbital.
     * Si salva solo l'impronta SHA-256: la chiave si vede una volta sola, alla creazione.
     *
     * @return void
     */
    public function up(): void
    {
        Schema::create('agent_tokens', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name', 60);
            $table->char('token_hash', 64)->unique();
            $table->string('last_four', 4);
            $table->boolean('can_manage_tasks')->default(false);
            $table->timestamp('last_used_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Elimina la tabella.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::dropIfExists('agent_tokens');
    }
};
