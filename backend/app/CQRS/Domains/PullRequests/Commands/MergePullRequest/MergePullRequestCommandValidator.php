<?php

namespace App\CQRS\Domains\PullRequests\Commands\MergePullRequest;

use Illuminate\Validation\ValidationException;
use App\CQRS\Domains\PullRequests\Support\EnsureOpenPullRequest;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Si mergiano solo PR aperte e non in bozza.
 */
class MergePullRequestCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica lo stato della PR.
     *
     * @param object $command Comando MergePullRequestCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var MergePullRequestCommand $command */
        if (EnsureOpenPullRequest::check($command->pullRequestId)->is_draft) {
            throw ValidationException::withMessages(['pull_request' => trans('pull_requests.draft')]);
        }
    }
}
