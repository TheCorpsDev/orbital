<?php

namespace App\CQRS\Domains\PullRequests\Commands\SetPullRequestAutoMerge;

use Illuminate\Validation\ValidationException;
use App\CQRS\Domains\PullRequests\Support\EnsureOpenPullRequest;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * L'auto-merge richiede una PR aperta di cui si conosce l'identificativo GraphQL.
 */
class SetPullRequestAutoMergeCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica i prerequisiti.
     *
     * @param object $command Comando SetPullRequestAutoMergeCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var SetPullRequestAutoMergeCommand $command */
        if (EnsureOpenPullRequest::check($command->pullRequestId)->node_id === null) {
            throw ValidationException::withMessages(['pull_request' => trans('pull_requests.auto_merge_unavailable')]);
        }
    }
}
