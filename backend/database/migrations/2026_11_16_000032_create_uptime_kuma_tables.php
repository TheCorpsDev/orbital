<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Integrazione con Uptime Kuma: collegamento (indirizzo e chiave API cifrata), monitor letti
     * da /metrics con il progetto a cui appartengono e storico dei controlli per l'uptime.
     *
     * @return void
     */
    public function up(): void
    {
        Schema::create('uptime_kuma_connections', function (Blueprint $table): void {
            $table->id();
            $table->string('url')->nullable();
            $table->text('api_key')->nullable();
            $table->string('key_last4', 4)->nullable();
            $table->unsignedTinyInteger('interval_minutes')->default(1);
            $table->timestamp('checked_at')->nullable();
            $table->string('error', 32)->nullable();
            $table->timestamp('error_at')->nullable();
            $table->timestamps();
        });

        Schema::create('uptime_monitors', function (Blueprint $table): void {
            $table->id();
            $table->unsignedInteger('kuma_id')->nullable()->index();
            $table->string('name')->index();
            $table->string('type', 32);
            $table->string('url', 2048)->nullable();
            $table->string('hostname')->nullable();
            $table->unsignedInteger('port')->nullable();
            $table->string('status', 16);
            $table->unsignedInteger('response_ms')->nullable();
            $table->integer('cert_days')->nullable();
            $table->timestamp('status_changed_at')->nullable();
            $table->timestamp('seen_at')->nullable();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('uptime_heartbeats', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('uptime_monitor_id')->constrained()->cascadeOnDelete();
            $table->string('status', 16);
            $table->unsignedInteger('response_ms')->nullable();
            $table->timestamp('checked_at');
            $table->index(['uptime_monitor_id', 'checked_at']);
        });
    }

    /**
     * Elimina le tabelle.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::dropIfExists('uptime_heartbeats');
        Schema::dropIfExists('uptime_monitors');
        Schema::dropIfExists('uptime_kuma_connections');
    }
};
