<?php

namespace App\Http\Controllers\Api\V1\Search;

use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use TheCorps\LaravelCqrs\Facades\QueryBus;
use App\Http\Requests\Api\V1\Search\SearchRequest;
use App\CQRS\Domains\Search\Queries\Search\SearchQuery;

/**
 * Ricerca ⌘K.
 */
class SearchController extends Controller
{
    use ApiResponse;

    /**
     * Risultati raggruppati per tipo.
     *
     * @param SearchRequest $request Parametro q.
     *
     * @return JsonResponse
     */
    public function __invoke(SearchRequest $request): JsonResponse
    {
        return $this->success(data: QueryBus::dispatch(new SearchQuery(term: trim((string) $request->validated('q')))));
    }
}
