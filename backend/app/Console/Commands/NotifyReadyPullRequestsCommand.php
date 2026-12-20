<?php

namespace App\Console\Commands;

use App\Models\PullRequest;
use Illuminate\Console\Command;
use App\Enums\NotificationEvent;
use App\Support\Notifications\Notifier;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Attributes\Description;

/**
 * Raccoglie in un solo avviso le PR Dependabot diventate pronte al merge.
 */
#[Signature('orbital:notify-ready')]
#[Description('Avvisa delle PR Dependabot pronte al merge non ancora segnalate')]
class NotifyReadyPullRequestsCommand extends Command
{
    /**
     * Esegue il comando.
     *
     * @param Notifier $notifier Servizio degli avvisi.
     *
     * @return int
     */
    public function handle(Notifier $notifier): int
    {
        $ready = PullRequest::query()->open()
            ->where('is_dependabot', true)
            ->whereNull('ready_notified_at')
            ->whereHas('repository', fn (Builder $q) => $q->visible()->where('auto_merge', false))
            ->with('repository.project')
            ->get()
            ->filter(fn (PullRequest $pr) => $pr->isReadyToMerge());

        if ($ready->isNotEmpty()) {
            $notifier->notify(
                NotificationEvent::PrsReady,
                trans_choice('notifications.prs_ready', $ready->count(), ['count' => $ready->count()]),
                url: '/dependabot',
                items: $ready->map(fn (PullRequest $pr) => [
                    'title' => $pr->dependency_name ? $pr->dependency_name . ' ' . $pr->dependency_from . ' → ' . $pr->dependency_to : $pr->title,
                    'url' => '/pull-request/' . $pr->id,
                    'project' => $pr->repository->project->name ?? $pr->repository->name,
                    'meta' => $pr->repository->name . ($pr->update_type ? ' · ' . $pr->update_type->value : ''),
                ])->values()->all(),
            );
            PullRequest::query()->whereKey($ready->modelKeys())->update(['ready_notified_at' => now()]);
        }

        return self::SUCCESS;
    }
}
