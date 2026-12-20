<?php

namespace App\CQRS\Domains\Sync\Commands\HandleGitHubWebhook;

use App\Models\Issue;
use App\Models\Repository;
use App\Events\IssueOpened;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use App\Jobs\SyncRepositoryJob;
use App\Events\PullRequestSynced;
use App\Models\GitHubInstallation;
use App\Events\WorkflowRunCompleted;
use App\Support\GitHub\GitHubPayloadMapper;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;
use App\CQRS\Domains\GitHub\Commands\SyncInstallationRepositories\SyncInstallationRepositoriesCommand;
use App\CQRS\Domains\GitHub\Commands\SyncInstallationRepositories\SyncInstallationRepositoriesCommandHandler;

/**
 * Aggiorna subito i dati dal payload (PR, esecuzioni, issue) e accoda una
 * sincronizzazione completa del repository per ricalcolare la CI.
 */
class HandleGitHubWebhookCommandHandler implements CommandHandlerInterface
{
    /** Eventi che cambiano lo stato della CI di un commit. */
    private const array CI_EVENTS = ['check_run', 'check_suite', 'status'];

    /**
     * Applica l'evento.
     *
     * @param HandleGitHubWebhookCommand $command Evento ricevuto.
     *
     * @return string Esito sintetico, per la risposta HTTP.
     */
    public function handle(HandleGitHubWebhookCommand $command): string
    {
        $payload = $command->payload;

        if (in_array($command->event, ['installation', 'installation_repositories'], true)) {
            return $this->syncInstallation($payload);
        }

        $repository = isset($payload['repository']['id'])
            ? Repository::query()->where('github_id', (int) $payload['repository']['id'])->first()
            : null;

        if ($repository === null || ! $repository->is_followed) {
            return 'ignored';
        }

        match ($command->event) {
            'pull_request' => $this->pullRequest($repository, (array) $payload['pull_request']),
            'workflow_run' => $this->workflowRun($repository, (array) $payload['workflow_run']),
            'issues' => $this->issue($repository, (array) $payload['issue'], (string) ($payload['action'] ?? '')),
            default => null,
        };

        if (in_array($command->event, [...self::CI_EVENTS, 'pull_request', 'workflow_run', 'release', 'push'], true)) {
            SyncRepositoryJob::dispatch($repository->id);
        }

        return 'processed';
    }

    /**
     * Salva la PR dal payload.
     *
     * @param Repository $repository Repository della PR.
     * @param array<string, mixed> $pr Payload della PR.
     *
     * @return void
     */
    private function pullRequest(Repository $repository, array $pr): void
    {
        $attributes = GitHubPayloadMapper::pullRequest($pr);
        $model = PullRequest::updateOrCreate(['github_id' => $attributes['github_id']], [...$attributes, 'repository_id' => $repository->id]);

        PullRequestSynced::dispatch($model);
    }

    /**
     * Salva l'esecuzione dal payload e segnala quelle concluse.
     *
     * @param Repository $repository Repository dell'esecuzione.
     * @param array<string, mixed> $run Payload dell'esecuzione.
     *
     * @return void
     */
    private function workflowRun(Repository $repository, array $run): void
    {
        $attributes = GitHubPayloadMapper::workflowRun($run);
        $model = WorkflowRun::updateOrCreate(['github_id' => $attributes['github_id']], [...$attributes, 'repository_id' => $repository->id]);

        if ($model->status === WorkflowRun::STATUS_COMPLETED) {
            WorkflowRunCompleted::dispatch($model);
        }
    }

    /**
     * Salva la issue dal payload.
     *
     * @param Repository $repository Repository della issue.
     * @param array<string, mixed> $issue Payload della issue.
     * @param string $action Azione del webhook (opened, closed…).
     *
     * @return void
     */
    private function issue(Repository $repository, array $issue, string $action): void
    {
        $attributes = GitHubPayloadMapper::issue($issue);
        $model = Issue::updateOrCreate(['github_id' => $attributes['github_id']], [...$attributes, 'repository_id' => $repository->id]);

        // Solo le issue aperte da altri: le proprie non servono come avviso.
        if ($action === 'opened' && strcasecmp((string) $model->author_login, $repository->owner) !== 0) {
            IssueOpened::dispatch($model);
        }
    }

    /**
     * Risincronizza l'elenco dei repository di un'installazione già collegata.
     *
     * @param array<string, mixed> $payload Payload dell'evento.
     *
     * @return string
     */
    private function syncInstallation(array $payload): string
    {
        $installation = GitHubInstallation::query()->where('github_id', (int) ($payload['installation']['id'] ?? 0))->first();

        if ($installation === null) {
            return 'ignored';
        }

        if (($payload['action'] ?? '') === 'deleted') {
            $installation->delete();

            return 'processed';
        }

        app(SyncInstallationRepositoriesCommandHandler::class)->handle(
            new SyncInstallationRepositoriesCommand(installationId: $installation->id)
        );

        return 'processed';
    }
}
