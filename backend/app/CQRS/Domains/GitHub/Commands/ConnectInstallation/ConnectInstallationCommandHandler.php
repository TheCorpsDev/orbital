<?php

namespace App\CQRS\Domains\GitHub\Commands\ConnectInstallation;

use App\Models\GitHubInstallation;
use App\Support\GitHub\GitHubAppClient;
use App\Exceptions\GitHub\InstallationNotAllowedException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;
use App\CQRS\Domains\GitHub\Commands\SyncInstallationRepositories\SyncInstallationRepositoriesCommand;
use App\CQRS\Domains\GitHub\Commands\SyncInstallationRepositories\SyncInstallationRepositoriesCommandHandler;

/**
 * Verifica l'installazione presso GitHub, controlla che l'account sia autorizzato,
 * la salva e scarica subito l'elenco dei repository accessibili.
 */
class ConnectInstallationCommandHandler implements CommandHandlerInterface
{
    /** Crea una nuova istanza. */
    public function __construct(
        private GitHubAppClient $client,
    ) {}

    /**
     * Collega l'installazione.
     *
     * @param ConnectInstallationCommand $command Installazione da collegare.
     *
     * @return GitHubInstallation
     */
    public function handle(ConnectInstallationCommand $command): GitHubInstallation
    {
        $data = $this->client->getInstallation($command->githubInstallationId);
        $allowed = array_map('strtolower', (array) config('github.allowed_logins'));

        if (! in_array(strtolower($data->accountLogin), $allowed, true)) {
            throw new InstallationNotAllowedException(trans('github.installation_not_allowed'));
        }

        $installation = GitHubInstallation::updateOrCreate(
            ['github_id' => $data->githubId],
            [
                'account_login' => $data->accountLogin,
                'account_type' => $data->accountType,
                'account_avatar_url' => $data->accountAvatarUrl,
                'repository_selection' => $data->repositorySelection,
                'suspended_at' => $data->suspendedAt,
            ],
        );

        app(SyncInstallationRepositoriesCommandHandler::class)->handle(
            new SyncInstallationRepositoriesCommand(installationId: $installation->id)
        );

        return $installation->refresh();
    }
}
