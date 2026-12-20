<?php

namespace App\Http\Controllers\Api\V1\Issues;

use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use App\Http\Requests\Api\V1\Lists\ListRequest;
use App\Http\Resources\Api\V1\Issues\IssueResource;
use App\CQRS\Domains\Issues\Queries\ListIssues\ListIssuesQuery;

/**
 * Elenco delle issue.
 */
class IssueController extends Controller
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
        $items = QueryBus::dispatch(new ListIssuesQuery(
            repositoryId: $request->validated('repository_id') !== null ? (int) $request->validated('repository_id') : null,
            projectId: $request->validated('project_id') !== null ? (int) $request->validated('project_id') : null,
            groupId: $request->validated('group_id') !== null ? (int) $request->validated('group_id') : null,
            filters: $request->filters(),
            limit: (int) $request->validated('limit', 100),
        ));

        return $this->success(data: IssueResource::collection($items));
    }
}
