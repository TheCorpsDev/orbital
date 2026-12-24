<?php

namespace App\Support\GitHub;

use App\Enums\IssueState;
use App\Support\BusinessRules;
use App\Enums\PullRequestState;

/**
 * Converte i payload dell'API e dei webhook GitHub negli attributi dei modelli.
 */
final class GitHubPayloadMapper
{
    /**
     * Attributi di una pull request (escluso lo stato della CI, calcolato a parte).
     *
     * @param array<string, mixed> $pr Payload della PR.
     *
     * @return array<string, mixed>
     */
    public static function pullRequest(array $pr): array
    {
        $author = $pr['user']['login'] ?? null;
        $isDependabot = $author === DependabotTitle::BOT_LOGIN;
        $state = ($pr['merged_at'] ?? null) !== null
            ? PullRequestState::Merged
            : (($pr['state'] ?? 'open') === 'open' ? PullRequestState::Open : PullRequestState::Closed);

        $attributes = [
            'github_id' => (int) $pr['id'],
            'node_id' => $pr['node_id'] ?? null,
            'number' => (int) $pr['number'],
            'title' => (string) $pr['title'],
            'body' => self::text($pr['body'] ?? null),
            'author_login' => $author,
            'is_dependabot' => $isDependabot,
            'is_draft' => (bool) ($pr['draft'] ?? false),
            'state' => $state,
            'head_ref' => (string) ($pr['head']['ref'] ?? ''),
            'head_repo' => ($pr['head']['repo']['full_name'] ?? null) ?: null,
            'head_sha' => (string) ($pr['head']['sha'] ?? ''),
            'base_ref' => (string) ($pr['base']['ref'] ?? ''),
            'html_url' => (string) $pr['html_url'],
            'labels' => array_values(array_map(fn (array $l) => (string) $l['name'], $pr['labels'] ?? [])),
            'auto_merge_enabled' => ($pr['auto_merge'] ?? null) !== null,
            'opened_at' => GitHubDate::parse($pr['created_at'] ?? null),
            'github_updated_at' => GitHubDate::parse($pr['updated_at'] ?? null),
            'merged_at' => GitHubDate::parse($pr['merged_at'] ?? null),
            'closed_at' => GitHubDate::parse($pr['closed_at'] ?? null),
        ];

        foreach (['additions', 'deletions', 'changed_files', 'mergeable_state'] as $detail) {
            if (array_key_exists($detail, $pr)) {
                $attributes[$detail] = $pr[$detail];
            }
        }

        if (array_key_exists('comments', $pr)) {
            $attributes['comments_count'] = (int) $pr['comments'] + (int) ($pr['review_comments'] ?? 0);
        }

        if ($isDependabot) {
            $attributes = [...$attributes, ...DependabotTitle::parse($attributes['title'], $attributes['head_ref'], $attributes['body'])];
        }

        return $attributes;
    }

    /**
     * Attributi di un'esecuzione di workflow.
     *
     * @param array<string, mixed> $run Payload dell'esecuzione.
     *
     * @return array<string, mixed>
     */
    public static function workflowRun(array $run): array
    {
        $started = GitHubDate::parse($run['run_started_at'] ?? $run['created_at'] ?? null);
        $updated = GitHubDate::parse($run['updated_at'] ?? null);
        $completed = ($run['status'] ?? '') === 'completed';
        $path = $run['path'] ?? null;

        return [
            'github_id' => (int) $run['id'],
            'workflow_id' => isset($run['workflow_id']) ? (int) $run['workflow_id'] : null,
            'workflow_name' => $path ? basename((string) $path) : (string) ($run['name'] ?? 'workflow'),
            'workflow_path' => $path,
            'run_number' => (int) ($run['run_number'] ?? 0),
            'run_attempt' => (int) ($run['run_attempt'] ?? 1),
            'event' => (string) ($run['event'] ?? 'push'),
            'status' => (string) ($run['status'] ?? 'queued'),
            'conclusion' => $run['conclusion'] ?? null,
            'head_branch' => $run['head_branch'] ?? null,
            'head_sha' => (string) ($run['head_sha'] ?? ''),
            'display_title' => mb_substr((string) ($run['display_title'] ?? $run['name'] ?? ''), 0, 512),
            'actor_login' => $run['actor']['login'] ?? $run['triggering_actor']['login'] ?? null,
            'html_url' => (string) ($run['html_url'] ?? ''),
            'pull_request_number' => isset($run['pull_requests'][0]['number']) ? (int) $run['pull_requests'][0]['number'] : null,
            'run_started_at' => $started,
            'github_updated_at' => $updated,
            'duration_seconds' => $completed && $started && $updated ? max(0, (int) $started->diffInSeconds($updated)) : null,
        ];
    }

    /**
     * Attributi di una issue.
     *
     * @param array<string, mixed> $issue Payload della issue.
     *
     * @return array<string, mixed>
     */
    public static function issue(array $issue): array
    {
        return [
            'github_id' => (int) $issue['id'],
            'number' => (int) $issue['number'],
            'title' => mb_substr((string) $issue['title'], 0, 512),
            'body' => self::text($issue['body'] ?? null),
            'state' => ($issue['state'] ?? 'open') === 'open' ? IssueState::Open : IssueState::Closed,
            'author_login' => $issue['user']['login'] ?? null,
            'labels' => array_values(array_map(fn (array $l) => (string) $l['name'], $issue['labels'] ?? [])),
            'comments_count' => (int) ($issue['comments'] ?? 0),
            'html_url' => (string) $issue['html_url'],
            'opened_at' => GitHubDate::parse($issue['created_at'] ?? null),
            'github_updated_at' => GitHubDate::parse($issue['updated_at'] ?? null),
            'closed_at' => GitHubDate::parse($issue['closed_at'] ?? null),
        ];
    }

    /**
     * Testo libero di GitHub, tagliato alla capienza della colonna senza spezzare i caratteri.
     *
     * @param mixed $value Valore del payload.
     *
     * @return string|null
     */
    private static function text(mixed $value): ?string
    {
        return is_string($value) ? mb_strcut($value, 0, BusinessRules::TEXT_COLUMN_MAX_BYTES, 'UTF-8') : null;
    }
}
