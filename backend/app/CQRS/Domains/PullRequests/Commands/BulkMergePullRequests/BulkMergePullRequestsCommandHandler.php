<?php

namespace App\CQRS\Domains\PullRequests\Commands\BulkMergePullRequests;

use App\Models\PullRequest;
use App\Enums\NotificationEvent;
use App\Support\Notifications\Notifier;
use App\Exceptions\GitHub\GitHubApiException;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;
use App\CQRS\Domains\PullRequests\Commands\MergePullRequest\MergePullRequestCommand;
use App\CQRS\Domains\PullRequests\Commands\MergePullRequest\MergePullRequestCommandHandler;
use App\CQRS\Domains\PullRequests\Commands\MergePullRequest\MergePullRequestCommandValidator;

/**
 * Mergia le PR una alla volta: un errore su una non ferma le altre.
 */
class BulkMergePullRequestsCommandHandler implements CommandHandlerInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param MergePullRequestCommandValidator $validator Regole del merge singolo.
     * @param MergePullRequestCommandHandler $merge Merge singolo.
     * @param Notifier $notifier Avvisi (riepilogo in app del merge in blocco).
     */
    public function __construct(
        private MergePullRequestCommandValidator $validator,
        private MergePullRequestCommandHandler $merge,
        private Notifier $notifier,
    ) {}

    /**
     * Esegue i merge.
     *
     * @param BulkMergePullRequestsCommand $command PR da mergiare.
     *
     * @return list<array{id: int, merged: bool, message: string|null}>
     */
    public function handle(BulkMergePullRequestsCommand $command): array
    {
        $results = [];

        foreach ($command->pullRequestIds as $id) {
            $single = new MergePullRequestCommand(pullRequestId: $id, deleteBranch: $command->deleteBranch);

            try {
                $this->validator->validate($single);
                $this->merge->handle($single);
                $results[] = ['id' => $id, 'merged' => true, 'message' => null];
            } catch (ValidationException $e) {
                $results[] = ['id' => $id, 'merged' => false, 'message' => collect($e->errors())->flatten()->first()];
            } catch (GitHubApiException $e) {
                $results[] = ['id' => $id, 'merged' => false, 'message' => $e->getMessage()];
            }
        }

        $merged = array_column(array_filter($results, fn (array $r) => $r['merged']), 'id');

        if (count($merged) > 1) {
            $projects = PullRequest::query()->whereKey($merged)->distinct()->count('repository_id');
            $this->notifier->notify(
                NotificationEvent::Merged,
                trans('notifications.bulk_merged', ['count' => count($merged), 'projects' => $projects]),
                url: '/dependabot',
            );
        }

        return $results;
    }
}
