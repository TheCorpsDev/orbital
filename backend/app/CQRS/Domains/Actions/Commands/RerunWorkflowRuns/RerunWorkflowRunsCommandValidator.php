<?php

namespace App\CQRS\Domains\Actions\Commands\RerunWorkflowRuns;

use App\Models\WorkflowRun;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Si riesegue solo un'esecuzione conclusa.
 */
class RerunWorkflowRunsCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica lo stato delle esecuzioni.
     *
     * @param object $command Comando RerunWorkflowRunsCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var RerunWorkflowRunsCommand $command */
        $running = WorkflowRun::query()->whereKey($command->runIds)->where('status', '!=', WorkflowRun::STATUS_COMPLETED)->exists();

        if ($running) {
            throw ValidationException::withMessages(['run' => trans('actions.still_running')]);
        }
    }
}
