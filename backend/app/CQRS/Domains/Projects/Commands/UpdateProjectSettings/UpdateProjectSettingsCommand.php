<?php

namespace App\CQRS\Domains\Projects\Commands\UpdateProjectSettings;

use App\Enums\MergeMethod;
use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che salva la scheda Impostazioni del Dettaglio progetto. I campi null non cambiano.
 */
#[BroadcastsChanges(RealtimeTopic::Projects)]
#[CommandHandler(UpdateProjectSettingsCommandHandler::class)]
readonly class UpdateProjectSettingsCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $repositoryId Progetto da aggiornare.
     * @param bool|null $autoMerge Auto-merge di patch e minor con CI verde.
     * @param bool|null $telegramAlerts Avvisi Telegram del progetto.
     * @param bool|null $groupDependabot Raggruppa gli aggiornamenti Dependabot.
     * @param bool|null $followDeploy Mostra lo stato del deploy.
     * @param MergeMethod|null $mergeMethod Metodo di merge predefinito.
     * @param string|null $deployWorkflow Workflow di deploy ("" per nessuno).
     * @param bool|null $archived Archivia o ripristina il progetto in Orbital.
     */
    public function __construct(
        public int $repositoryId,
        public ?bool $autoMerge = null,
        public ?bool $telegramAlerts = null,
        public ?bool $groupDependabot = null,
        public ?bool $followDeploy = null,
        public ?MergeMethod $mergeMethod = null,
        public ?string $deployWorkflow = null,
        public ?bool $archived = null,
    ) {}
}
