<?php

namespace App\Support\Projects;

use App\Models\Task;
use App\Models\Project;
use App\Models\Repository;
use App\Models\RepositoryRole;
use App\Support\Tasks\Attachments;

/**
 * Regole dei progetti: spostare un repository da un progetto all'altro ed eliminare un progetto.
 */
final class Projects
{
    /**
     * Sposta un repository in un progetto; il progetto che resta senza repository e senza task viene eliminato.
     *
     * @param int $repositoryId Repository da spostare.
     * @param Project $target Progetto di arrivo.
     * @param int|null $roleId Ruolo nel nuovo progetto (null per tenere quello attuale).
     *
     * @return void
     */
    public static function move(int $repositoryId, Project $target, ?int $roleId = null): void
    {
        $repository = Repository::findOrFail($repositoryId);
        $previous = $repository->project_id;

        $repository->update(array_filter(['project_id' => $target->id, 'project_role_id' => $roleId]));

        if ($previous !== null && $previous !== $target->id) {
            $old = Project::find($previous);
            if ($old !== null && ! $old->repositories()->exists() && ! $old->tasks()->exists()) {
                self::destroy($old);
            }
        }
    }

    /**
     * Toglie dal progetto un repository che non si segue più. Il progetto sparisce se non ha altri repository
     * seguiti né task; con dei task resta (nascosto) e il repository ci rientra se lo si segue di nuovo.
     *
     * @param Repository $repository Repository non più seguito.
     *
     * @return void
     */
    public static function release(Repository $repository): void
    {
        $project = $repository->project;

        if ($project === null) {
            return;
        }

        $othersFollowed = $project->repositories()->where('is_followed', true)->whereKeyNot($repository->id)->exists();

        if (! $othersFollowed && $project->tasks()->exists()) {
            return;
        }

        Repository::withoutEvents(fn () => $repository->forceFill(['project_id' => null, 'project_role_id' => RepositoryRole::mainId()])->save());

        if (! $project->repositories()->exists() && ! $project->tasks()->exists()) {
            self::destroy($project);
        }
    }

    /**
     * Elimina un progetto con logo e allegati dei suoi task (colonne e task seguono per cascata).
     *
     * @param Project $project Progetto.
     *
     * @return void
     */
    public static function destroy(Project $project): void
    {
        $tasks = Task::query()->where('project_id', $project->id)->get();

        if ($project->logo_path !== null) {
            Logos::disk()->delete($project->logo_path);
        }

        $project->delete();
        $tasks->each(fn (Task $task) => Attachments::purge($task));
    }
}
