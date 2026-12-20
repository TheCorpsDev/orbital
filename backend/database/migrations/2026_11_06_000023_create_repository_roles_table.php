<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Ruoli dei repository gestibili dall'utente: sostituiscono l'elenco fisso Codice, Deploy, Documentazione, Altro.
     * Il ruolo "principale" (Codice) decide quale repository fa da riferimento del progetto.
     *
     * @return void
     */
    public function up(): void
    {
        Schema::create('repository_roles', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 40);
            $table->unsignedInteger('position')->default(0);
            $table->boolean('is_main')->default(false);
            $table->timestamps();
        });

        $ids = [];
        foreach (['code' => ['Codice', true], 'deploy' => ['Deploy', false], 'docs' => ['Documentazione', false], 'other' => ['Altro', false]] as $key => [$name, $main]) {
            $ids[$key] = DB::table('repository_roles')->insertGetId([
                'name' => $name,
                'position' => count($ids),
                'is_main' => $main,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        Schema::table('repositories', function (Blueprint $table): void {
            $table->foreignId('project_role_id')->nullable()->after('project_id')->constrained('repository_roles')->nullOnDelete();
        });

        foreach ($ids as $key => $id) {
            DB::table('repositories')->where('project_role', $key)->update(['project_role_id' => $id]);
        }

        Schema::table('repositories', function (Blueprint $table): void {
            $table->dropColumn('project_role');
        });
    }

    /**
     * Torna ai quattro ruoli fissi (gli altri diventano "Altro").
     *
     * @return void
     */
    public function down(): void
    {
        Schema::table('repositories', function (Blueprint $table): void {
            $table->string('project_role', 16)->default('code')->after('project_id');
        });

        $map = ['Codice' => 'code', 'Deploy' => 'deploy', 'Documentazione' => 'docs'];
        foreach (DB::table('repository_roles')->get() as $role) {
            DB::table('repositories')->where('project_role_id', $role->id)->update(['project_role' => $map[$role->name] ?? 'other']);
        }

        Schema::table('repositories', fn (Blueprint $table) => $table->dropConstrainedForeignId('project_role_id'));
        Schema::dropIfExists('repository_roles');
    }
};
