<?php

namespace App\CQRS\Domains\Projects\Commands\ReorderProjects;

use App\Models\Project;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Tutti i progetti indicati devono esistere.
 */
class ReorderProjectsCommandValidator implements ValidatesCommandInterface
{
    /**
     * Controlla gli identificativi ricevuti.
     *
     * @param object $command Comando ReorderProjectsCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var ReorderProjectsCommand $command */
        if (Project::query()->whereKey($command->projectIds)->count() !== count($command->projectIds)) {
            throw ValidationException::withMessages(['project_ids' => trans('projects.order_mismatch')]);
        }
    }
}
