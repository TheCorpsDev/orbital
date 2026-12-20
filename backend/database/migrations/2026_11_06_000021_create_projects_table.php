<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

/**
 * Progetti sopra i repository: un progetto ha nome, colore, logo, insiemi, board e task, e contiene
 * uno o più repository con un ruolo (Codice, Deploy…). Ogni repository esistente diventa un progetto da solo.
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
        Schema::create('projects', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 100);
            $table->text('description')->nullable();
            $table->string('color', 16)->nullable();
            $table->string('logo_path')->nullable();
            $table->string('board_name', 60)->nullable();
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::create('group_project', function (Blueprint $table): void {
            $table->foreignId('group_id')->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->primary(['group_id', 'project_id']);
        });

        Schema::table('repositories', function (Blueprint $table): void {
            $table->foreignId('project_id')->nullable()->after('github_installation_id')->constrained()->nullOnDelete();
            $table->string('project_role', 16)->default('code')->after('project_id');
        });
        Schema::table('tasks', function (Blueprint $table): void {
            $table->foreignId('project_id')->nullable()->after('id')->constrained()->cascadeOnDelete();
        });
        Schema::table('board_columns', function (Blueprint $table): void {
            $table->foreignId('project_id')->nullable()->after('id')->constrained()->cascadeOnDelete();
        });

        // Un progetto per ogni repository, con nome, colore, logo, nome della board e insiemi del repository.
        foreach (DB::table('repositories')->orderBy('id')->get() as $repository) {
            $projectId = DB::table('projects')->insertGetId([
                'name' => $repository->name,
                'description' => $repository->description,
                'color' => $repository->color,
                'logo_path' => $repository->logo_path,
                'board_name' => $repository->board_name,
                'position' => $repository->id,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            DB::table('repositories')->where('id', $repository->id)->update(['project_id' => $projectId]);
            DB::table('tasks')->where('repository_id', $repository->id)->update(['project_id' => $projectId]);
            DB::table('board_columns')->where('repository_id', $repository->id)->update(['project_id' => $projectId]);
            foreach (DB::table('group_repository')->where('repository_id', $repository->id)->pluck('group_id') as $groupId) {
                DB::table('group_project')->insert(['group_id' => $groupId, 'project_id' => $projectId]);
            }
        }

        Schema::table('tasks', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('repository_id');
        });
        // Su MySQL l'indice (repository_id, position) regge la foreign key: prima la chiave, poi l'indice.
        Schema::table('board_columns', function (Blueprint $table): void {
            $table->dropForeign(['repository_id']);
            $table->dropIndex(['repository_id', 'position']);
            $table->dropColumn('repository_id');
            $table->index(['project_id', 'position']);
        });
        Schema::table('repositories', function (Blueprint $table): void {
            $table->dropColumn(['color', 'logo_path', 'board_name']);
        });
        Schema::dropIfExists('group_repository');
    }

    /**
     * Annulla la migrazione: ogni progetto torna sul suo primo repository (i progetti con più repository si separano).
     *
     * @return void
     */
    public function down(): void
    {
        Schema::create('group_repository', function (Blueprint $table): void {
            $table->foreignId('group_id')->constrained()->cascadeOnDelete();
            $table->foreignId('repository_id')->constrained()->cascadeOnDelete();
            $table->primary(['group_id', 'repository_id']);
        });
        Schema::table('repositories', function (Blueprint $table): void {
            $table->string('board_name', 60)->nullable();
            $table->string('color', 16)->nullable();
            $table->string('logo_path')->nullable();
        });
        Schema::table('tasks', function (Blueprint $table): void {
            $table->foreignId('repository_id')->nullable()->after('id')->constrained()->cascadeOnDelete();
        });
        Schema::table('board_columns', function (Blueprint $table): void {
            $table->foreignId('repository_id')->nullable()->after('id')->constrained()->cascadeOnDelete();
        });

        foreach (DB::table('projects')->get() as $project) {
            $first = DB::table('repositories')->where('project_id', $project->id)->orderBy('id')->value('id');
            if ($first === null) {
                continue;
            }
            DB::table('repositories')->where('id', $first)->update(['color' => $project->color, 'logo_path' => $project->logo_path, 'board_name' => $project->board_name]);
            DB::table('tasks')->where('project_id', $project->id)->update(['repository_id' => $first]);
            DB::table('board_columns')->where('project_id', $project->id)->update(['repository_id' => $first]);
            foreach (DB::table('group_project')->where('project_id', $project->id)->pluck('group_id') as $groupId) {
                DB::table('group_repository')->insert(['group_id' => $groupId, 'repository_id' => $first]);
            }
        }

        Schema::table('tasks', fn (Blueprint $table) => $table->dropConstrainedForeignId('project_id'));
        Schema::table('board_columns', function (Blueprint $table): void {
            $table->dropForeign(['project_id']);
            $table->dropIndex(['project_id', 'position']);
            $table->dropColumn('project_id');
            $table->index(['repository_id', 'position']);
        });
        Schema::table('repositories', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('project_id');
            $table->dropColumn('project_role');
        });
        Schema::dropIfExists('group_project');
        Schema::dropIfExists('projects');
    }
};
