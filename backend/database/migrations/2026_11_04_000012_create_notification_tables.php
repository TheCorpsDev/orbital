<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Notifiche in app, iscrizioni alle notifiche push e marcature per gli avvisi raggruppati.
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
        Schema::create('inbox_notifications', function (Blueprint $table): void {
            $table->id();
            $table->string('type', 16)->index();
            $table->string('event', 32);
            $table->string('title', 512);
            $table->foreignId('repository_id')->nullable()->constrained()->nullOnDelete();
            $table->string('url')->nullable();
            $table->json('channels')->nullable();
            $table->timestamp('read_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('push_subscriptions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->text('endpoint');
            $table->string('endpoint_hash', 64)->unique();
            $table->string('public_key');
            $table->string('auth_token');
            $table->string('device')->nullable();
            $table->timestamps();
        });

        Schema::table('pull_requests', function (Blueprint $table): void {
            $table->timestamp('ready_notified_at')->nullable()->after('closed_at');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->text('two_factor_secret')->nullable()->after('password');
            $table->timestamp('two_factor_confirmed_at')->nullable()->after('two_factor_secret');
        });
    }

    /**
     * Annulla la migrazione.
     *
     * @return void
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn(['two_factor_secret', 'two_factor_confirmed_at']);
        });
        Schema::table('pull_requests', function (Blueprint $table): void {
            $table->dropColumn('ready_notified_at');
        });
        Schema::dropIfExists('push_subscriptions');
        Schema::dropIfExists('inbox_notifications');
    }
};
