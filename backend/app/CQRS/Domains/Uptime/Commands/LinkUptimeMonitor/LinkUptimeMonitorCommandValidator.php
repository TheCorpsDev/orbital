<?php

namespace App\CQRS\Domains\Uptime\Commands\LinkUptimeMonitor;

use App\Models\Project;
use App\Models\UptimeMonitor;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il monitor deve esistere e il progetto, se indicato, deve essere tra quelli seguiti.
 */
class LinkUptimeMonitorCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica monitor e progetto.
     *
     * @param object $command Comando LinkUptimeMonitorCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var LinkUptimeMonitorCommand $command */
        UptimeMonitor::query()->findOrFail($command->monitorId);

        if ($command->projectId !== null && ! Project::query()->visible()->whereKey($command->projectId)->exists()) {
            throw ValidationException::withMessages(['project_id' => trans('uptime.project_not_found')]);
        }
    }
}
