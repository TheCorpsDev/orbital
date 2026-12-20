<?php

namespace App\Data\GitHub;

use Carbon\CarbonImmutable;
use App\Enums\GitHubAccountType;
use App\Enums\RepositorySelection;

/**
 * DTO di un'installazione della GitHub App restituita dall'API GitHub.
 */
readonly class GitHubInstallationData
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $githubId Identificativo dell'installazione su GitHub.
     * @param string $accountLogin Login dell'account (utente o organizzazione).
     * @param GitHubAccountType $accountType Tipo di account.
     * @param string|null $accountAvatarUrl Avatar dell'account.
     * @param RepositorySelection $repositorySelection Ambito dei repository concessi.
     * @param CarbonImmutable|null $suspendedAt Data di sospensione, se sospesa.
     */
    public function __construct(
        public int $githubId,
        public string $accountLogin,
        public GitHubAccountType $accountType,
        public ?string $accountAvatarUrl,
        public RepositorySelection $repositorySelection,
        public ?CarbonImmutable $suspendedAt,
    ) {}

    /**
     * Costruisce il DTO dalla risposta JSON dell'API GitHub.
     *
     * @param array<string, mixed> $payload Oggetto installazione restituito da GitHub.
     *
     * @return self
     */
    public static function fromApi(array $payload): self
    {
        return new self(
            githubId: (int) $payload['id'],
            accountLogin: (string) $payload['account']['login'],
            accountType: GitHubAccountType::tryFrom((string) ($payload['account']['type'] ?? '')) ?? GitHubAccountType::User,
            accountAvatarUrl: $payload['account']['avatar_url'] ?? null,
            repositorySelection: RepositorySelection::tryFrom((string) ($payload['repository_selection'] ?? '')) ?? RepositorySelection::Selected,
            suspendedAt: isset($payload['suspended_at']) ? CarbonImmutable::parse($payload['suspended_at']) : null,
        );
    }
}
