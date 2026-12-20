<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Solo i repository seguiti hanno un progetto: toglie i repository non seguiti dai loro progetti
     * ed elimina i progetti rimasti vuoti e senza task.
     *
     * @return void
     */
    public function up(): void
    {
        foreach (DB::table('repositories')->where('is_followed', false)->whereNotNull('project_id')->orderBy('id')->get() as $repository) {
            $projectId = $repository->project_id;
            $othersFollowed = DB::table('repositories')->where('project_id', $projectId)->where('is_followed', true)->where('id', '!=', $repository->id)->exists();
            $hasTasks = DB::table('tasks')->where('project_id', $projectId)->exists();

            if (! $othersFollowed && $hasTasks) {
                continue;
            }

            DB::table('repositories')->where('id', $repository->id)->update(['project_id' => null, 'project_role' => 'code']);

            if (! DB::table('repositories')->where('project_id', $projectId)->exists() && ! $hasTasks) {
                $logo = DB::table('projects')->where('id', $projectId)->value('logo_path');
                DB::table('projects')->where('id', $projectId)->delete();
                if ($logo !== null) {
                    Storage::disk('local')->delete($logo);
                }
            }
        }
    }

    /**
     * Non c'è modo di ricostruire i progetti eliminati.
     *
     * @return void
     */
    public function down(): void {}
};
