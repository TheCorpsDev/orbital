<?php

namespace App\CQRS\Domains\Projects\Commands\UpdateProjectSettings;

use App\Models\Repository;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Applica le impostazioni del progetto.
 */
class UpdateProjectSettingsCommandHandler implements CommandHandlerInterface
{
    /**
     * Aggiorna il repository.
     *
     * @param UpdateProjectSettingsCommand $command Modifiche.
     *
     * @return Repository
     */
    public function handle(UpdateProjectSettingsCommand $command): Repository
    {
        $repository = Repository::findOrFail($command->repositoryId);

        $changes = array_filter([
            'auto_merge' => $command->autoMerge,
            'telegram_alerts' => $command->telegramAlerts,
            'group_dependabot' => $command->groupDependabot,
            'follow_deploy' => $command->followDeploy,
            'merge_method' => $command->mergeMethod,
        ], fn ($value) => $value !== null);

        if ($command->deployWorkflow !== null) {
            $changes['deploy_workflow'] = $command->deployWorkflow === '' ? null : $command->deployWorkflow;
        }

        if ($command->archived !== null) {
            $changes['archived_in_orbital_at'] = $command->archived ? now() : null;
        }

        $repository->update($changes);

        return $repository->load('project.groups');
    }
}
