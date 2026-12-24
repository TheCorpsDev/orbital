<?php

namespace App\Support\GitHub;

use App\Enums\CiStatus;
use App\Models\Repository;
use App\Support\Pagination;
use Illuminate\Http\Client\Response;
use Illuminate\Http\Client\PendingRequest;
use App\Exceptions\GitHub\GitHubApiException;
use Illuminate\Http\Client\ConnectionException;
use Symfony\Component\HttpFoundation\Response as HttpStatus;

/**
 * Letture dell'API GitHub sui singoli repository (pull request, CI, Actions, issue, release, avvisi).
 */
class GitHubRepositoryClient
{
    /** Conclusioni dei check considerate fallite. */
    private const array FAILED_CHECKS = ['failure', 'timed_out', 'cancelled', 'action_required', 'startup_failure'];

    /**
     * Crea una nuova istanza.
     *
     * @param GitHubAppClient $app Client autenticato come GitHub App.
     */
    public function __construct(
        private GitHubAppClient $app,
    ) {}

    /**
     * Richiesta autenticata come l'installazione che possiede il repository.
     *
     * @param Repository $repository Repository di destinazione.
     *
     * @return PendingRequest
     */
    public function http(Repository $repository): PendingRequest
    {
        return $this->app->forInstallation($repository->installation->github_id);
    }

    /**
     * Esegue una chiamata sul repository con gestione uniforme degli errori.
     *
     * @param callable(): Response $call Chiamata HTTP.
     *
     * @return Response
     */
    public function call(callable $call): Response
    {
        return $this->app->call($call);
    }

    /**
     * Pull request aperte.
     *
     * @param Repository $repository Repository da leggere.
     *
     * @return list<array<string, mixed>>
     */
    public function openPullRequests(Repository $repository): array
    {
        return $this->paginate($repository, "/repos/{$repository->full_name}/pulls", ['state' => 'open']);
    }

    /**
     * Dettaglio di una pull request (righe cambiate, stato di mergiabilità).
     *
     * @param Repository $repository Repository della PR.
     * @param int $number Numero della PR.
     *
     * @return array<string, mixed>
     */
    public function pullRequest(Repository $repository, int $number): array
    {
        return (array) $this->call(fn () => $this->http($repository)->get("/repos/{$repository->full_name}/pulls/{$number}"))->json();
    }

    /**
     * Stato sintetico della CI di un commit: check run (Actions e app) più gli status classici.
     *
     * @param Repository $repository Repository del commit.
     * @param string $sha Commit da controllare.
     *
     * @return CiStatus
     */
    public function ciStatus(Repository $repository, string $sha): CiStatus
    {
        [$checks, $complete] = $this->allChecks($repository, $sha);
        $status = $this->call(fn () => $this->http($repository)->get("/repos/{$repository->full_name}/commits/{$sha}/status"));
        $combined = (string) $status->json('state', '');
        $hasStatuses = (int) $status->json('total_count', 0) > 0;

        if ($checks === [] && ! $hasStatuses) {
            return CiStatus::None;
        }

        $conclusions = array_map(
            fn (array $check) => $check['status'] === 'completed' ? ($check['conclusion'] ?? 'neutral') : 'pending',
            $checks,
        );

        if ($hasStatuses) {
            $conclusions[] = match ($combined) {
                'failure', 'error' => 'failure',
                'pending' => 'pending',
                default => 'success',
            };
        }

        if (array_intersect($conclusions, self::FAILED_CHECKS) !== []) {
            return CiStatus::Failure;
        }

        // Con un elenco incompleto non si può dire che sia andato tutto bene: l'auto-merge si fida di questo stato.
        return ! $complete || in_array('pending', $conclusions, true) ? CiStatus::Pending : CiStatus::Success;
    }

    /**
     * Tutti i check run di un commit, una pagina alla volta.
     *
     * @param Repository $repository Repository del commit.
     * @param string $sha Commit da controllare.
     * @param Response|null $first Prima pagina, se è già stata letta insieme ad altro.
     *
     * @return array{0: list<array<string, mixed>>, 1: bool} Check run letti e se sono tutti quelli annunciati da GitHub.
     */
    private function allChecks(Repository $repository, string $sha, ?Response $first = null): array
    {
        $checks = [];
        $total = 0;

        for ($page = 1; $page <= Pagination::GITHUB_MAX_PAGES; $page++) {
            $response = $page === 1 && $first !== null ? $first : $this->call(fn () => $this->http($repository)
                ->get("/repos/{$repository->full_name}/commits/{$sha}/check-runs", ['per_page' => Pagination::GITHUB_PER_PAGE, 'page' => $page]));
            $batch = array_values((array) $response->json('check_runs', []));
            $total = (int) $response->json('total_count', 0);
            array_push($checks, ...$batch);

            if ($batch === [] || count($checks) >= $total) {
                break;
            }
        }

        return [$checks, count($checks) >= $total];
    }

    /**
     * Esecuzioni recenti dei workflow.
     *
     * @param Repository $repository Repository da leggere.
     *
     * @return list<array<string, mixed>>
     */
    public function workflowRuns(Repository $repository): array
    {
        return array_values((array) $this->call(fn () => $this->http($repository)
            ->get("/repos/{$repository->full_name}/actions/runs", ['per_page' => Pagination::WORKFLOW_RUNS_PER_SYNC]))
            ->json('workflow_runs', []));
    }

    /**
     * Issue aperte (l'endpoint restituisce anche le PR: vengono scartate).
     *
     * @param Repository $repository Repository da leggere.
     *
     * @return list<array<string, mixed>>
     */
    public function openIssues(Repository $repository): array
    {
        $items = $this->paginate($repository, "/repos/{$repository->full_name}/issues", ['state' => 'open']);

        return array_values(array_filter($items, fn (array $issue) => ! isset($issue['pull_request'])));
    }

    /**
     * Tag dell'ultima release pubblicata, null se non ce ne sono.
     *
     * @param Repository $repository Repository da leggere.
     *
     * @return string|null
     */
    public function latestReleaseTag(Repository $repository): ?string
    {
        $response = $this->optional(fn () => $this->http($repository)->get("/repos/{$repository->full_name}/releases/latest"));

        return $response ? $response->json('tag_name') : null;
    }

    /**
     * Dati del repository su GitHub (descrizione, sito, argomenti, licenza, stelle…); null se non raggiungibile.
     *
     * @param Repository $repository Repository da leggere.
     *
     * @return array<string, mixed>|null
     */
    public function details(Repository $repository): ?array
    {
        $response = $this->optional(fn () => $this->http($repository)->get("/repos/{$repository->full_name}"));

        return $response ? (array) $response->json() : null;
    }

    /**
     * Byte di codice per linguaggio.
     *
     * @param Repository $repository Repository da leggere.
     *
     * @return array<string, int>
     */
    public function languages(Repository $repository): array
    {
        $response = $this->optional(fn () => $this->http($repository)->get("/repos/{$repository->full_name}/languages"));

        return $response ? array_map('intval', (array) $response->json()) : [];
    }

    /**
     * Contributori in ordine di contributi (prima pagina).
     *
     * @param Repository $repository Repository da leggere.
     *
     * @return list<array<string, mixed>>
     */
    public function contributors(Repository $repository): array
    {
        $response = $this->optional(fn () => $this->http($repository)
            ->get("/repos/{$repository->full_name}/contributors", ['per_page' => Pagination::GITHUB_PER_PAGE]));

        return $response ? array_values((array) $response->json()) : [];
    }

    /**
     * Ultima release pubblicata (tag, nome, data, link); null se non ce ne sono.
     *
     * @param Repository $repository Repository da leggere.
     *
     * @return array<string, mixed>|null
     */
    public function latestRelease(Repository $repository): ?array
    {
        $response = $this->optional(fn () => $this->http($repository)->get("/repos/{$repository->full_name}/releases/latest"));

        return $response ? (array) $response->json() : null;
    }

    /**
     * Dati della scheda Info (dettagli, linguaggi, contributori, ultima release) chiesti a GitHub in parallelo.
     *
     * Ciò che GitHub non restituisce (403, 404, rete) arriva vuoto, come nelle letture singole.
     *
     * @param Repository $repository Repository da leggere.
     *
     * @return array{details: array<string, mixed>|null, languages: array<string, int>, contributors: list<array<string, mixed>>, release: array<string, mixed>|null}
     */
    public function projectInfo(Repository $repository): array
    {
        $base = "/repos/{$repository->full_name}";
        $responses = $this->app->poolForInstallation($repository->installation->github_id, [
            'details' => [$base],
            'languages' => ["{$base}/languages"],
            'contributors' => ["{$base}/contributors", ['per_page' => Pagination::GITHUB_PER_PAGE]],
            'release' => ["{$base}/releases/latest"],
        ]);
        $ok = fn (string $name) => ($responses[$name] ?? null)?->successful() ? $responses[$name] : null;

        return [
            'details' => $ok('details') ? (array) $ok('details')->json() : null,
            'languages' => $ok('languages') ? array_map('intval', (array) $ok('languages')->json()) : [],
            'contributors' => $ok('contributors') ? array_values((array) $ok('contributors')->json()) : [],
            'release' => $ok('release') ? (array) $ok('release')->json() : null,
        ];
    }

    /**
     * Controlli, file e commenti di una PR, chiesti a GitHub in parallelo.
     *
     * @param Repository $repository Repository della PR.
     * @param int $number Numero della PR.
     * @param string $sha Ultimo commit della PR.
     *
     * @return array{checks: list<array<string, mixed>>, files: list<array<string, mixed>>, comments: list<array<string, mixed>>}
     */
    public function pullRequestActivity(Repository $repository, int $number, string $sha): array
    {
        $base = "/repos/{$repository->full_name}";
        $page = ['per_page' => Pagination::GITHUB_PER_PAGE];
        $responses = $this->pool($repository, [
            'checks' => ["{$base}/commits/{$sha}/check-runs", $page],
            'files' => ["{$base}/pulls/{$number}/files", $page],
            'comments' => ["{$base}/issues/{$number}/comments", $page],
        ]);

        return [
            'checks' => $this->allChecks($repository, $sha, $responses['checks'])[0],
            'files' => $this->paginate($repository, "{$base}/pulls/{$number}/files", [], $responses['files']),
            'comments' => $this->paginate($repository, "{$base}/issues/{$number}/comments", [], $responses['comments']),
        ];
    }

    /**
     * Job e artefatti di un'esecuzione, chiesti a GitHub in parallelo.
     *
     * @param Repository $repository Repository dell'esecuzione.
     * @param int $runId Identificativo dell'esecuzione su GitHub.
     *
     * @return array{jobs: list<array<string, mixed>>, artifacts: list<array<string, mixed>>}
     */
    public function runDetails(Repository $repository, int $runId): array
    {
        $base = "/repos/{$repository->full_name}/actions/runs/{$runId}";
        $responses = $this->pool($repository, [
            'jobs' => ["{$base}/jobs", ['per_page' => Pagination::GITHUB_PER_PAGE]],
            'artifacts' => ["{$base}/artifacts"],
        ]);

        return [
            'jobs' => array_values((array) $responses['jobs']->json('jobs', [])),
            'artifacts' => array_values((array) $responses['artifacts']->json('artifacts', [])),
        ];
    }

    /**
     * Più letture in parallelo, tutte necessarie: se una non riesce l'errore è quello delle letture singole.
     *
     * @param Repository $repository Repository da leggere.
     * @param array<string, array{0: string, 1?: array<string, mixed>}> $requests Nome => [percorso, parametri].
     *
     * @return array<string, Response>
     */
    private function pool(Repository $repository, array $requests): array
    {
        $responses = $this->app->poolForInstallation($repository->installation->github_id, $requests);

        return array_map(
            fn (?Response $response): Response => $this->call(fn () => $response ?? throw new ConnectionException),
            $responses,
        );
    }

    /**
     * Avvisi Dependabot aperti; null se l'app non ha il permesso o gli avvisi sono disattivati.
     *
     * @param Repository $repository Repository da leggere.
     *
     * @return int|null
     */
    public function openSecurityAlerts(Repository $repository): ?int
    {
        $response = $this->optional(fn () => $this->http($repository)
            ->get("/repos/{$repository->full_name}/dependabot/alerts", ['state' => 'open', 'per_page' => Pagination::GITHUB_PER_PAGE]));

        return $response ? count((array) $response->json()) : null;
    }

    /**
     * Pubblica un commento (anche i comandi "@dependabot …").
     *
     * @param Repository $repository Repository.
     * @param int $number Numero della issue o PR.
     * @param string $body Testo del commento.
     *
     * @return array<string, mixed>
     */
    public function comment(Repository $repository, int $number, string $body): array
    {
        return (array) $this->call(fn () => $this->http($repository)
            ->post("/repos/{$repository->full_name}/issues/{$number}/comments", ['body' => $body]))->json();
    }

    /**
     * Mergia una pull request, solo se la testa è ancora quella attesa.
     *
     * @param Repository $repository Repository della PR.
     * @param int $number Numero della PR.
     * @param string $method squash, merge o rebase.
     * @param string $sha Commit di testa atteso.
     *
     * @return void
     */
    public function merge(Repository $repository, int $number, string $method, string $sha): void
    {
        $this->call(fn () => $this->http($repository)->put("/repos/{$repository->full_name}/pulls/{$number}/merge", [
            'merge_method' => $method,
            'sha' => $sha,
        ]));
    }

    /**
     * Elimina un branch (dopo il merge).
     *
     * @param Repository $repository Repository.
     * @param string $branch Nome del branch.
     *
     * @return void
     */
    public function deleteBranch(Repository $repository, string $branch): void
    {
        $this->optional(fn () => $this->http($repository)->delete("/repos/{$repository->full_name}/git/refs/heads/" . implode('/', array_map('rawurlencode', explode('/', $branch)))));
    }

    /**
     * Aggiorna il branch della PR con la base (PR non di Dependabot).
     *
     * @param Repository $repository Repository della PR.
     * @param int $number Numero della PR.
     *
     * @return void
     */
    public function updateBranch(Repository $repository, int $number): void
    {
        $this->call(fn () => $this->http($repository)->put("/repos/{$repository->full_name}/pulls/{$number}/update-branch"));
    }

    /**
     * Chiude una pull request senza mergiarla.
     *
     * @param Repository $repository Repository della PR.
     * @param int $number Numero della PR.
     *
     * @return void
     */
    public function closePullRequest(Repository $repository, int $number): void
    {
        $this->call(fn () => $this->http($repository)->patch("/repos/{$repository->full_name}/pulls/{$number}", ['state' => 'closed']));
    }

    /**
     * Attiva o disattiva l'auto-merge nativo di GitHub (GraphQL).
     *
     * @param Repository $repository Repository della PR.
     * @param string $nodeId Identificativo GraphQL della PR.
     * @param string $method squash, merge o rebase.
     * @param bool $enabled Attiva (true) o disattiva (false).
     *
     * @return void
     */
    public function setAutoMerge(Repository $repository, string $nodeId, string $method, bool $enabled): void
    {
        $query = $enabled
            ? 'mutation($id: ID!, $method: PullRequestMergeMethod!) { enablePullRequestAutoMerge(input: {pullRequestId: $id, mergeMethod: $method}) { clientMutationId } }'
            : 'mutation($id: ID!) { disablePullRequestAutoMerge(input: {pullRequestId: $id}) { clientMutationId } }';

        $response = $this->call(fn () => $this->http($repository)->post('/graphql', [
            'query' => $query,
            'variables' => array_filter(['id' => $nodeId, 'method' => $enabled ? strtoupper($method) : null]),
        ]));

        if ($response->json('errors') !== null) {
            throw new GitHubApiException((string) $response->json('errors.0.message'));
        }
    }

    /**
     * Job di un'esecuzione, con gli step.
     *
     * @param Repository $repository Repository.
     * @param int $runId Identificativo GitHub dell'esecuzione.
     *
     * @return list<array<string, mixed>>
     */
    public function runJobs(Repository $repository, int $runId): array
    {
        return array_values((array) $this->call(fn () => $this->http($repository)
            ->get("/repos/{$repository->full_name}/actions/runs/{$runId}/jobs", ['per_page' => Pagination::GITHUB_PER_PAGE]))
            ->json('jobs', []));
    }

    /**
     * Log testuale di un job (GitHub risponde con un redirect al file).
     *
     * Null quando GitHub non ha il log: job ancora in corso, log scaduto o cancellato.
     *
     * @param Repository $repository Repository.
     * @param int $jobId Identificativo GitHub del job.
     *
     * @return string|null
     */
    public function jobLog(Repository $repository, int $jobId): ?string
    {
        $response = null;

        try {
            return $this->call(function () use (&$response, $repository, $jobId): Response {
                return $response = $this->http($repository)->accept('*/*')
                    ->get("/repos/{$repository->full_name}/actions/jobs/{$jobId}/logs");
            })->body();
        } catch (GitHubApiException $e) {
            if ($response !== null && in_array($response->status(), [HttpStatus::HTTP_NOT_FOUND, HttpStatus::HTTP_GONE], true)) {
                return null;
            }

            throw $e;
        }
    }

    /**
     * Riesegue un'esecuzione, tutta o solo i job falliti.
     *
     * @param Repository $repository Repository.
     * @param int $runId Identificativo GitHub dell'esecuzione.
     * @param bool $failedOnly Solo i job falliti.
     *
     * @return void
     */
    public function rerun(Repository $repository, int $runId, bool $failedOnly): void
    {
        $path = $failedOnly ? 'rerun-failed-jobs' : 'rerun';
        $this->call(fn () => $this->http($repository)->post("/repos/{$repository->full_name}/actions/runs/{$runId}/{$path}"));
    }

    /**
     * Annulla un'esecuzione in corso.
     *
     * @param Repository $repository Repository.
     * @param int $runId Identificativo GitHub dell'esecuzione.
     *
     * @return void
     */
    public function cancel(Repository $repository, int $runId): void
    {
        $this->call(fn () => $this->http($repository)->post("/repos/{$repository->full_name}/actions/runs/{$runId}/cancel"));
    }

    /**
     * Legge tutte le pagine di un elenco.
     *
     * @param Repository $repository Repository di destinazione.
     * @param string $path Percorso dell'API.
     * @param array<string, mixed> $query Parametri aggiuntivi.
     * @param Response|null $first Prima pagina, se è già stata letta.
     *
     * @return list<array<string, mixed>>
     */
    private function paginate(Repository $repository, string $path, array $query, ?Response $first = null): array
    {
        $items = [];

        for ($page = 1; $page <= Pagination::GITHUB_MAX_PAGES; $page++) {
            $response = $page === 1 && $first !== null ? $first : $this->call(fn () => $this->http($repository)
                ->get($path, [...$query, 'per_page' => Pagination::GITHUB_PER_PAGE, 'page' => $page]));
            $batch = (array) $response->json();
            array_push($items, ...array_values($batch));

            if (count($batch) < Pagination::GITHUB_PER_PAGE) {
                break;
            }
        }

        return $items;
    }

    /**
     * Chiamata il cui fallimento per permessi o assenza (403/404) non è un errore.
     *
     * @param callable(): Response $call Chiamata HTTP.
     *
     * @return Response|null
     */
    private function optional(callable $call): ?Response
    {
        try {
            $response = $call();
        } catch (ConnectionException) {
            return null;
        }

        if (in_array($response->status(), [HttpStatus::HTTP_FORBIDDEN, HttpStatus::HTTP_NOT_FOUND], true)) {
            return null;
        }

        return $response->successful() ? $response : null;
    }
}
