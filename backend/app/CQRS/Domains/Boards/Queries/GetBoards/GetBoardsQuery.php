<?php

namespace App\CQRS\Domains\Boards\Queries\GetBoards;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query delle board: quella generale e quella di ogni progetto seguito.
 */
#[DoNotLog]
#[QueryHandler(GetBoardsQueryHandler::class)]
readonly class GetBoardsQuery implements QueryInterface {}
