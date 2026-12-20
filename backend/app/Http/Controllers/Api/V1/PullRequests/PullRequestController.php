<?php

namespace App\Http\Controllers\Api\V1\PullRequests;

use App\Enums\MergeMethod;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\Http\Requests\Api\V1\Lists\ListRequest;
use App\Http\Requests\Api\V1\PullRequests\CommentRequest;
use App\Http\Requests\Api\V1\PullRequests\AutoMergeRequest;
use App\Http\Resources\Api\V1\PullRequests\PullRequestResource;
use App\Http\Requests\Api\V1\PullRequests\PullRequestIdsRequest;
use App\Http\Requests\Api\V1\PullRequests\MergePullRequestRequest;
use App\Http\Resources\Api\V1\PullRequests\PullRequestDetailResource;
use App\CQRS\Domains\PullRequests\Queries\GetPullRequest\GetPullRequestQuery;
use App\CQRS\Domains\PullRequests\Queries\ListPullRequests\ListPullRequestsQuery;
use App\CQRS\Domains\PullRequests\Commands\ClosePullRequest\ClosePullRequestCommand;
use App\CQRS\Domains\PullRequests\Commands\MergePullRequest\MergePullRequestCommand;
use App\CQRS\Domains\PullRequests\Commands\RebasePullRequest\RebasePullRequestCommand;
use App\CQRS\Domains\PullRequests\Commands\CommentOnPullRequest\CommentOnPullRequestCommand;
use App\CQRS\Domains\PullRequests\Commands\BulkMergePullRequests\BulkMergePullRequestsCommand;
use App\CQRS\Domains\PullRequests\Commands\IgnoreDependabotVersion\IgnoreDependabotVersionCommand;
use App\CQRS\Domains\PullRequests\Commands\SetPullRequestAutoMerge\SetPullRequestAutoMergeCommand;

/**
 * Pull request: elenco, dettaglio, merge singolo e in blocco, rebase, auto-merge, chiusura e commenti.
 */
class PullRequestController extends Controller
{
    use ApiResponse;

    /**
     * Elenco filtrato.
     *
     * @param ListRequest $request Filtri.
     *
     * @return JsonResponse
     */
    public function index(ListRequest $request): JsonResponse
    {
        $items = QueryBus::dispatch(new ListPullRequestsQuery(
            repositoryId: $request->validated('repository_id') !== null ? (int) $request->validated('repository_id') : null,
            projectId: $request->validated('project_id') !== null ? (int) $request->validated('project_id') : null,
            groupId: $request->validated('group_id') !== null ? (int) $request->validated('group_id') : null,
            filters: $request->filters(),
            limit: (int) $request->validated('limit', 100),
        ));

        return $this->success(data: PullRequestResource::collection($items));
    }

    /**
     * Dettaglio di una pull request.
     *
     * @param int $pullRequest Identificativo della PR.
     *
     * @return JsonResponse
     */
    public function show(int $pullRequest): JsonResponse
    {
        return $this->success(data: new PullRequestDetailResource(QueryBus::dispatch(new GetPullRequestQuery(pullRequestId: $pullRequest))));
    }

    /**
     * Mergia una pull request.
     *
     * @param MergePullRequestRequest $request Opzioni del merge.
     * @param int $pullRequest Identificativo della PR.
     *
     * @return JsonResponse
     */
    public function merge(MergePullRequestRequest $request, int $pullRequest): JsonResponse
    {
        $method = $request->validated('method');

        $merged = CommandBus::dispatch(new MergePullRequestCommand(
            pullRequestId: $pullRequest,
            method: is_string($method) ? MergeMethod::from($method) : null,
            deleteBranch: (bool) $request->validated('delete_branch', false),
        ));

        return $this->success(data: new PullRequestResource($merged), message: trans('pull_requests.merged'));
    }

    /**
     * Mergia più pull request.
     *
     * @param PullRequestIdsRequest $request PR da mergiare.
     *
     * @return JsonResponse
     */
    public function bulkMerge(PullRequestIdsRequest $request): JsonResponse
    {
        $results = CommandBus::dispatch(new BulkMergePullRequestsCommand(
            pullRequestIds: $request->ids(),
            deleteBranch: (bool) $request->validated('delete_branch', false),
        ));
        $merged = count(array_filter($results, fn (array $r) => $r['merged']));

        return $this->success(
            data: ['results' => $results, 'merged' => $merged, 'failed' => count($results) - $merged],
            message: trans('pull_requests.bulk_merged', ['merged' => $merged, 'failed' => count($results) - $merged]),
        );
    }

    /**
     * Chiede il rebase di una o più pull request.
     *
     * @param PullRequestIdsRequest $request PR da riallineare.
     *
     * @return JsonResponse
     */
    public function rebase(PullRequestIdsRequest $request): JsonResponse
    {
        $count = CommandBus::dispatch(new RebasePullRequestCommand(pullRequestIds: $request->ids()));

        return $this->success(data: ['count' => $count], message: trans('pull_requests.rebase_requested'));
    }

    /**
     * Chiede a Dependabot di ignorare le versioni proposte.
     *
     * @param PullRequestIdsRequest $request PR di Dependabot.
     *
     * @return JsonResponse
     */
    public function ignore(PullRequestIdsRequest $request): JsonResponse
    {
        $count = CommandBus::dispatch(new IgnoreDependabotVersionCommand(pullRequestIds: $request->ids()));

        return $this->success(data: ['count' => $count], message: trans('pull_requests.ignored'));
    }

    /**
     * Attiva o disattiva l'auto-merge.
     *
     * @param AutoMergeRequest $request Stato voluto.
     * @param int $pullRequest Identificativo della PR.
     *
     * @return JsonResponse
     */
    public function autoMerge(AutoMergeRequest $request, int $pullRequest): JsonResponse
    {
        $enabled = (bool) $request->validated('enabled');
        $updated = CommandBus::dispatch(new SetPullRequestAutoMergeCommand(pullRequestId: $pullRequest, enabled: $enabled));

        return $this->success(
            data: new PullRequestResource($updated),
            message: trans($enabled ? 'pull_requests.auto_merge_on' : 'pull_requests.auto_merge_off'),
        );
    }

    /**
     * Chiude una pull request.
     *
     * @param int $pullRequest Identificativo della PR.
     *
     * @return JsonResponse
     */
    public function close(int $pullRequest): JsonResponse
    {
        $closed = CommandBus::dispatch(new ClosePullRequestCommand(pullRequestId: $pullRequest));

        return $this->success(data: new PullRequestResource($closed), message: trans('pull_requests.closed'));
    }

    /**
     * Pubblica un commento.
     *
     * @param CommentRequest $request Testo.
     * @param int $pullRequest Identificativo della PR.
     *
     * @return JsonResponse
     */
    public function comment(CommentRequest $request, int $pullRequest): JsonResponse
    {
        $comment = CommandBus::dispatch(new CommentOnPullRequestCommand(pullRequestId: $pullRequest, body: (string) $request->validated('body')));

        return $this->created(data: [
            'id' => $comment['id'] ?? null,
            'author' => $comment['user']['login'] ?? null,
            'body' => $comment['body'] ?? '',
            'created_at' => $comment['created_at'] ?? null,
        ], message: trans('pull_requests.commented'));
    }
}
