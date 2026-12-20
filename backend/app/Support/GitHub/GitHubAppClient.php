<?php

namespace App\Support\GitHub;

use Firebase\JWT\JWT;
use App\Support\Pagination;
use App\Support\BusinessRules;
use Illuminate\Http\Client\Pool;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use App\Data\GitHub\GitHubRepositoryData;
use Illuminate\Http\Client\PendingRequest;
use App\Data\GitHub\GitHubInstallationData;
use App\Exceptions\GitHub\GitHubApiException;
use Illuminate\Http\Client\ConnectionException;
use App\Exceptions\GitHub\GitHubAppNotConfiguredException;

/**
 * Client dell'API GitHub autenticato come GitHub App.
 *
 * Firma un JWT con la chiave privata dell'app per le chiamate a livello di app
 * (/app/...) e ottiene token di installazione, tenuti in cache, per leggere i
 * repository in cui l'app è installata.
 */
class GitHubAppClient
{
    /**
     * Indirizzo della pagina GitHub da cui installare l'app su un account.
     *
     * @return string
     */
    public function installUrl(): string
    {
        $slug = config('github.app.slug');

        if (! $slug) {
            throw new GitHubAppNotConfiguredException(trans('github.app_not_configured'));
        }

        return "https://github.com/apps/{$slug}/installations/new";
    }

    /**
     * Legge i dettagli di un'installazione dell'app.
     *
     * @param int $installationId Identificativo dell'installazione su GitHub.
     *
     * @return GitHubInstallationData
     */
    public function getInstallation(int $installationId): GitHubInstallationData
    {
        $response = $this->send(fn () => $this->asApp()->get("/app/installations/{$installationId}"));

        return GitHubInstallationData::fromApi($response->json());
    }

    /**
     * Elenca tutti i repository accessibili a un'installazione, scorrendo tutte le pagine.
     *
     * @param int $installationId Identificativo dell'installazione su GitHub.
     *
     * @return list<GitHubRepositoryData>
     */
    public function listInstallationRepositories(int $installationId): array
    {
        $repositories = [];

        for ($page = 1; $page <= Pagination::GITHUB_MAX_PAGES; $page++) {
            $response = $this->send(fn () => $this->asInstallation($installationId)->get('/installation/repositories', [
                'per_page' => Pagination::GITHUB_PER_PAGE,
                'page' => $page,
            ]));

            $items = $response->json('repositories', []);

            foreach ($items as $item) {
                $repositories[] = GitHubRepositoryData::fromApi($item);
            }

            if (count($items) < Pagination::GITHUB_PER_PAGE || count($repositories) >= (int) $response->json('total_count', 0)) {
                break;
            }
        }

        return $repositories;
    }

    /**
     * Restituisce un token di installazione valido, riusando quello in cache se non scaduto.
     *
     * @param int $installationId Identificativo dell'installazione su GitHub.
     *
     * @return string
     */
    public function installationToken(int $installationId): string
    {
        return Cache::remember(
            "github:installation-token:{$installationId}",
            BusinessRules::INSTALLATION_TOKEN_CACHE_SECONDS,
            fn () => (string) $this->send(
                fn () => $this->asApp()->post("/app/installations/{$installationId}/access_tokens")
            )->json('token'),
        );
    }

    /**
     * Dimentica il token di installazione in cache (es. dopo una revoca).
     *
     * @param int $installationId Identificativo dell'installazione su GitHub.
     *
     * @return void
     */
    public function forgetInstallationToken(int $installationId): void
    {
        Cache::forget("github:installation-token:{$installationId}");
    }

    /**
     * Richiesta autenticata come installazione, per i servizi che leggono e scrivono sui repository.
     *
     * @param int $installationId Identificativo dell'installazione su GitHub.
     *
     * @return PendingRequest
     */
    public function forInstallation(int $installationId): PendingRequest
    {
        return $this->asInstallation($installationId);
    }

    /**
     * Esegue una chiamata convertendo gli errori in GitHubApiException.
     *
     * @param callable(): Response $call Chiamata HTTP da eseguire.
     *
     * @return Response
     */
    public function call(callable $call): Response
    {
        return $this->send($call);
    }

    /**
     * Più GET in parallelo come installazione: un solo tempo di attesa di rete invece di uno per richiesta.
     *
     * @param int $installationId Identificativo dell'installazione su GitHub.
     * @param array<string, array{0: string, 1?: array<string, mixed>}> $requests Nome => [percorso, parametri].
     *
     * @return array<string, Response|null> Risposte per nome; null se la rete non ha risposto.
     */
    public function poolForInstallation(int $installationId, array $requests): array
    {
        $token = $this->installationToken($installationId);
        $responses = Http::pool(function (Pool $pool) use ($requests, $token): void {
            foreach ($requests as $name => $request) {
                $this->configure($pool->as($name))->withToken($token)->get($request[0], $request[1] ?? []);
            }
        });

        return array_map(fn ($response) => $response instanceof Response ? $response : null, $responses);
    }

    /**
     * Richiesta base verso l'API GitHub con intestazioni e timeout standard.
     *
     * @return PendingRequest
     */
    private function request(): PendingRequest
    {
        return $this->configure(Http::withOptions([]));
    }

    /**
     * Applica indirizzo, intestazioni e timeout standard dell'API GitHub.
     *
     * @param PendingRequest $request Richiesta da configurare.
     *
     * @return PendingRequest
     */
    private function configure(PendingRequest $request): PendingRequest
    {
        return $request->baseUrl((string) config('github.api_url'))
            ->acceptJson()
            ->withHeaders(['X-GitHub-Api-Version' => config('github.api_version')])
            ->timeout(15);
    }

    /**
     * Richiesta autenticata come GitHub App (JWT firmato con la chiave privata).
     *
     * @return PendingRequest
     */
    private function asApp(): PendingRequest
    {
        return $this->request()->withToken($this->appJwt());
    }

    /**
     * Richiesta autenticata come installazione dell'app.
     *
     * @param int $installationId Identificativo dell'installazione su GitHub.
     *
     * @return PendingRequest
     */
    private function asInstallation(int $installationId): PendingRequest
    {
        return $this->request()->withToken($this->installationToken($installationId));
    }

    /**
     * Esegue la chiamata e converte errori di rete o risposte non riuscite in GitHubApiException.
     *
     * @param callable(): Response $call Chiamata HTTP da eseguire.
     *
     * @return Response
     */
    private function send(callable $call): Response
    {
        try {
            $response = $call();
        } catch (ConnectionException $e) {
            throw new GitHubApiException(trans('github.unreachable'), previous: $e);
        }

        if ($response->failed()) {
            throw new GitHubApiException(trans('github.request_failed', ['status' => $response->status()]));
        }

        return $response;
    }

    /**
     * Firma il JWT RS256 con cui l'app si autentica presso GitHub.
     *
     * @return string
     */
    private function appJwt(): string
    {
        $appId = config('github.app.id');
        $keyPath = base_path((string) config('github.app.private_key_path'));

        if (! $appId || ! is_readable($keyPath)) {
            throw new GitHubAppNotConfiguredException(trans('github.app_not_configured'));
        }

        $now = time();

        return JWT::encode([
            'iat' => $now - BusinessRules::APP_JWT_CLOCK_SKEW_SECONDS,
            'exp' => $now + BusinessRules::APP_JWT_TTL_SECONDS,
            'iss' => (string) $appId,
        ], (string) file_get_contents($keyPath), 'RS256');
    }
}
