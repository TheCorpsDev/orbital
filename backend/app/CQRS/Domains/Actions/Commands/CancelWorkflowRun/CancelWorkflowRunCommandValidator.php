<?php

namespace App\CQRS\Domains\Actions\Commands\CancelWorkflowRun;

use App\Models\WorkflowRun;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Si annulla solo un'esecuzione non ancora conclusa.
 */
class CancelWorkflowRunCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica lo stato dell'esecuzione.
     *
     * @param object $command Comando CancelWorkflowRunCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var CancelWorkflowRunCommand $command */
        if (WorkflowRun::findOrFail($command->runId)->status === WorkflowRun::STATUS_COMPLETED) {
            throw ValidationException::withMessages(['run' => trans('actions.not_running')]);
        }
    }
}
