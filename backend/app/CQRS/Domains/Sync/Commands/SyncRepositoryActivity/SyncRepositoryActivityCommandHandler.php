<?php

namespace App\CQRS\Domains\Sync\Commands\SyncRepositoryActivity;

use App\Models\Issue;
use App\Enums\CiStatus;
use App\Enums\IssueState;
use App\Models\Repository;
use App\Models\PullRequest;
use App\Models\WorkflowRun;
use App\Support\Pagination;
use App\Enums\PullRequestState;
use App\Enums\NotificationEvent;
use Illuminate\Support\Facades\DB;
use App\Support\Notifications\Notifier;
use App\Support\GitHub\GitHubPayloadMapper;
use App\Exceptions\GitHub\GitHubApiException;
use App\Support\GitHub\GitHubRepositoryClient;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;
use App\CQRS\Domains\PullRequests\Commands\MergePullRequest\MergePullRequestCommand;
use App\CQRS\Domains\PullRequests\Commands\MergePullRequest\MergePullRequestCommandHandler;

/**
 * Allinea il database alle attività del repository su GitHub.
 *
 * Per contenere le chiamate, dettaglio e CI di una PR vengono riletti solo quando
 * cambiano commit o data di aggiornamento, o quando la CI era ancora in corso.
 */
class SyncRepositoryActivityCommandHandler implements CommandHandlerInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param GitHubRepositoryClient $github Client dei repository.
     * @param MergePullRequestCommandHandler $merge Merge singolo, per l'auto-merge del progetto.
     * @param Notifier $notifier Avvisi degli auto-merge completati.
     */
    public function __construct(
        private GitHubRepositoryClient $github,
        private MergePullRequestCommandHandler $merge,
        private Notifier $notifier,
    ) {}

    /**
     * Esegue la sincronizzazione.
     *
     * @param SyncRepositoryActivityCommand $command Repository da sincronizzare.
     *
     * @return Repository
     */
    public function handle(SyncRepositoryActivityCommand $command): Repository
    {
        $repository = Repository::with('installation')->findOrFail($command->repositoryId);

        $this->syncPullRequests($repository);
        $this->syncWorkflowRuns($repository);
        $this->syncIssues($repository);
        $this->autoMerge($repository);

        $repository->update([
            'latest_release_tag' => $this->github->latestReleaseTag($repository),
            'security_alerts_count' => $this->github->openSecurityAlerts($repository),
            'activity_synced_at' => now(),
        ]);

        return $repository;
    }

    /**
     * Pull request aperte; quelle non più aperte vengono chiuse.
     *
     * @param Repository $repository Repository da sincronizzare.
     *
     * @return void
     */
    private function syncPullRequests(Repository $repository): void
    {
        // Prima tutte le letture da GitHub (elenco, dettaglio e CI), fuori transazione.
        $pullRequests = [];

        foreach ($this->github->openPullRequests($repository) as $payload) {
            $attributes = GitHubPayloadMapper::pullRequest($payload);
            $existing = PullRequest::query()->where('github_id', $attributes['github_id'])->first();

            if ($this->needsDetail($existing, $attributes)) {
                $attributes = GitHubPayloadMapper::pullRequest($this->github->pullRequest($repository, $attributes['number']));
            }

            // La CI cambia senza toccare la data della PR (un controllo rilanciato, per esempio): si rilegge sempre,
            // così l'auto-merge non decide mai su un esito vecchio anche se un webhook non è arrivato.
            $attributes['ci_status'] = $this->github->ciStatus($repository, $attributes['head_sha']);
            $pullRequests[] = $attributes;
        }

        // Poi salvataggio e chiusura delle PR sparite insieme: l'elenco delle aperte resta coerente.
        DB::transaction(function () use ($repository, $pullRequests): void {
            foreach ($pullRequests as $attributes) {
                PullRequest::updateOrCreate(
                    ['github_id' => $attributes['github_id']],
                    [...$attributes, 'repository_id' => $repository->id],
                );
            }

            $repository->pullRequests()->open()->whereNotIn('github_id', array_column($pullRequests, 'github_id'))->update([
                'state' => PullRequestState::Closed,
                'closed_at' => now(),
            ]);
        });
    }

    /**
     * Serve rileggere il dettaglio della PR?
     *
     * @param PullRequest|null $existing PR già salvata.
     * @param array<string, mixed> $attributes Attributi appena letti dall'elenco.
     *
     * @return bool
     */
    private function needsDetail(?PullRequest $existing, array $attributes): bool
    {
        return $existing === null
            || $existing->head_sha !== $attributes['head_sha']
            || $existing->github_updated_at?->notEqualTo($attributes['github_updated_at'])
            || $existing->ci_status === CiStatus::Pending
            || $existing->additions === null;
    }

    /**
     * Esecuzioni recenti; si conservano solo le più nuove.
     *
     * @param Repository $repository Repository da sincronizzare.
     *
     * @return void
     */
    private function syncWorkflowRuns(Repository $repository): void
    {
        $runs = array_map(GitHubPayloadMapper::workflowRun(...), $this->github->workflowRuns($repository));

        DB::transaction(function () use ($repository, $runs): void {
            foreach ($runs as $attributes) {
                WorkflowRun::updateOrCreate(
                    ['github_id' => $attributes['github_id']],
                    [...$attributes, 'repository_id' => $repository->id],
                );
            }

            $keep = $repository->workflowRuns()
                ->orderByDesc('run_started_at')
                ->limit(Pagination::WORKFLOW_RUNS_KEPT)
                ->pluck('id');

            $repository->workflowRuns()->whereNotIn('id', $keep)->delete();
        });
    }

    /**
     * Issue aperte; quelle non più aperte vengono chiuse.
     *
     * @param Repository $repository Repository da sincronizzare.
     *
     * @return void
     */
    private function syncIssues(Repository $repository): void
    {
        $issues = array_map(GitHubPayloadMapper::issue(...), $this->github->openIssues($repository));

        DB::transaction(function () use ($repository, $issues): void {
            foreach ($issues as $attributes) {
                Issue::updateOrCreate(
                    ['github_id' => $attributes['github_id']],
                    [...$attributes, 'repository_id' => $repository->id],
                );
            }

            $repository->issues()
                ->where('state', IssueState::Open)
                ->whereNotIn('github_id', array_column($issues, 'github_id'))
                ->update(['state' => IssueState::Closed, 'closed_at' => now()]);
        });
    }

    /**
     * Con "Auto-merge patch e minor" attivo mergia le PR Dependabot pronte.
     * Quelle di cui non si riconosce il tipo di aggiornamento restano da mergiare a mano: potrebbero essere major.
     * Un merge fallito (es. conflitto appena nato) non blocca la sincronizzazione.
     *
     * @param Repository $repository Repository sincronizzato.
     *
     * @return void
     */
    private function autoMerge(Repository $repository): void
    {
        if (! $repository->auto_merge) {
            return;
        }

        // GitHub crea i controlli di un job solo quando parte: finché un workflow del commit non è finito,
        // i controlli tutti verdi non bastano.
        $running = $repository->workflowRuns()->where('status', '!=', WorkflowRun::STATUS_COMPLETED)->pluck('head_sha')->all();

        $ready = $repository->pullRequests()->open()->where('is_dependabot', true)->whereNotIn('head_sha', $running)->get()
            ->filter(fn (PullRequest $pr) => $pr->isReadyToMerge() && $pr->update_type !== null && ! $pr->is_draft);

        foreach ($ready as $pullRequest) {
            try {
                $this->merge->handle(new MergePullRequestCommand(pullRequestId: $pullRequest->id, deleteBranch: true));
                $this->notifier->notify(
                    NotificationEvent::Merged,
                    trans('notifications.auto_merged', ['package' => $pullRequest->dependency_name, 'to' => $pullRequest->dependency_to]),
                    $repository,
                    '/pull-request/' . $pullRequest->id,
                );
            } catch (GitHubApiException $e) {
                report($e);
            }
        }
    }
}
