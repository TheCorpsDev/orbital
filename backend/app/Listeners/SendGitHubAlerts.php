<?php

namespace App\Listeners;

use App\Enums\UpdateType;
use App\Events\IssueOpened;
use App\Enums\PullRequestState;
use App\Enums\NotificationEvent;
use App\Events\PullRequestSynced;
use App\Events\WorkflowRunCompleted;
use App\Support\Notifications\Notifier;

/**
 * Trasforma gli eventi dei webhook in avvisi: CI fallita, nuovi aggiornamenti, nuove issue.
 *
 * Laravel registra i metodi handle* da solo (scoperta automatica degli eventi): non aggiungere
 * Event::listen per questi eventi, o ogni avviso partirebbe due volte.
 */
class SendGitHubAlerts
{
    /**
     * Crea una nuova istanza.
     *
     * @param Notifier $notifier Servizio degli avvisi.
     */
    public function __construct(
        private Notifier $notifier,
    ) {}

    /**
     * Esecuzione conclusa: avvisa solo se fallita.
     *
     * @param WorkflowRunCompleted $event Evento.
     *
     * @return void
     */
    public function handleWorkflowRun(WorkflowRunCompleted $event): void
    {
        $run = $event->run->loadMissing('repository');

        if ($run->outcome() !== 'fail' || $run->conclusion === 'cancelled') {
            return;
        }

        $onMain = $run->head_branch === $run->repository->default_branch;
        $title = $onMain || $run->pull_request_number === null
            ? trans('notifications.ci_failed', ['workflow' => $run->workflow_name, 'branch' => $run->head_branch])
            : trans('notifications.ci_failed_pr', ['workflow' => $run->workflow_name, 'number' => $run->pull_request_number]);

        $this->notifier->notify(
            $onMain ? NotificationEvent::CiFailedMain : NotificationEvent::CiFailedPr,
            $title,
            $run->repository,
            '/actions/' . $run->id,
        );
    }

    /**
     * PR nuova di Dependabot: avviso di major o di nuovo aggiornamento.
     *
     * @param PullRequestSynced $event Evento.
     *
     * @return void
     */
    public function handlePullRequest(PullRequestSynced $event): void
    {
        $pr = $event->pullRequest->loadMissing('repository');

        if (! $pr->wasRecentlyCreated || ! $pr->is_dependabot || $pr->state !== PullRequestState::Open) {
            return;
        }

        $major = $pr->update_type === UpdateType::Major;
        $params = ['package' => $pr->dependency_name, 'from' => $pr->dependency_from, 'to' => $pr->dependency_to];

        $this->notifier->notify(
            $major ? NotificationEvent::NewMajor : NotificationEvent::NewUpdate,
            trans($major ? 'notifications.new_major' : 'notifications.new_update', $params),
            $pr->repository,
            '/pull-request/' . $pr->id,
        );
    }

    /**
     * Issue aperta da altri.
     *
     * @param IssueOpened $event Evento.
     *
     * @return void
     */
    public function handleIssue(IssueOpened $event): void
    {
        $issue = $event->issue->loadMissing('repository');
        $projectId = $issue->repository?->project_id;

        $this->notifier->notify(
            NotificationEvent::NewIssue,
            trans('notifications.new_issue', ['number' => $issue->number, 'title' => $issue->title]),
            $issue->repository,
            $projectId ? '/issue?progetto=' . $projectId : '/issue',
        );
    }
}
