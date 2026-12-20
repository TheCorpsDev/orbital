<?php

namespace App\CQRS\Domains\PullRequests\Commands\IgnoreDependabotVersion;

use Illuminate\Validation\ValidationException;
use App\CQRS\Domains\PullRequests\Support\EnsureOpenPullRequest;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * "Ignora versione" vale solo per PR aperte di Dependabot.
 */
class IgnoreDependabotVersionCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica le PR.
     *
     * @param object $command Comando IgnoreDependabotVersionCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var IgnoreDependabotVersionCommand $command */
        $ids = $command->pullRequestIds;

        foreach ($ids as $id) {
            if (! EnsureOpenPullRequest::check($id)->is_dependabot) {
                throw ValidationException::withMessages(['pull_request_ids' => trans('pull_requests.only_dependabot')]);
            }
        }
    }
}
