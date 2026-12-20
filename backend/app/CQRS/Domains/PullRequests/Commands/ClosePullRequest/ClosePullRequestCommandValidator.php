<?php

namespace App\CQRS\Domains\PullRequests\Commands\ClosePullRequest;

use App\CQRS\Domains\PullRequests\Support\EnsureOpenPullRequest;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Si chiudono solo PR aperte.
 */
class ClosePullRequestCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica lo stato della PR.
     *
     * @param object $command Comando ClosePullRequestCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var ClosePullRequestCommand $command */
        EnsureOpenPullRequest::check($command->pullRequestId);
    }
}
