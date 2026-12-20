<?php

namespace App\CQRS\Domains\Projects\Commands\DeleteProject;

use App\Models\Project;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Si elimina solo un progetto senza repository: prima si spostano altrove.
 */
class DeleteProjectCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica che il progetto sia vuoto.
     *
     * @param object $command Comando DeleteProjectCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var DeleteProjectCommand $command */
        if (Project::findOrFail($command->projectId)->repositories()->exists()) {
            throw ValidationException::withMessages(['project' => trans('projects.not_empty')]);
        }
    }
}
