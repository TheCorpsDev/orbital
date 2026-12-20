<?php

namespace App\CQRS\Domains\PullRequests\Support;

use App\Models\PullRequest;
use App\Enums\PullRequestState;
use Illuminate\Validation\ValidationException;

/**
 * Regola di dominio condivisa: le azioni valgono solo su PR ancora aperte.
 */
final class EnsureOpenPullRequest
{
    /**
     * Carica la PR e verifica che sia aperta.
     *
     * @param int $pullRequestId Pull request da verificare.
     *
     * @return PullRequest
     */
    public static function check(int $pullRequestId): PullRequest
    {
        $pullRequest = PullRequest::findOrFail($pullRequestId);

        if ($pullRequest->state !== PullRequestState::Open) {
            throw ValidationException::withMessages(['pull_request' => trans('pull_requests.not_open')]);
        }

        return $pullRequest;
    }
}
