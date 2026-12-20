<?php

namespace App\Data\GitHub;

use Carbon\CarbonImmutable;

/**
 * DTO di un repository restituito dall'API GitHub, ridotto ai campi che Orbital salva.
 */
readonly class GitHubRepositoryData
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $githubId Identificativo numerico del repository su GitHub.
     * @param string $owner Login del proprietario.
     * @param string $name Nome del repository.
     * @param string $fullName Nome completo owner/nome.
     * @param string|null $description Descrizione del repository.
     * @param bool $isPrivate Indica se il repository è privato.
     * @param bool $isArchived Indica se il repository è archiviato.
     * @param string|null $language Linguaggio principale rilevato da GitHub.
     * @param string $defaultBranch Branch predefinito.
     * @param string $htmlUrl Indirizzo del repository su github.com.
     * @param CarbonImmutable|null $pushedAt Data dell'ultimo push.
     */
    public function __construct(
        public int $githubId,
        public string $owner,
        public string $name,
        public string $fullName,
        public ?string $description,
        public bool $isPrivate,
        public bool $isArchived,
        public ?string $language,
        public string $defaultBranch,
        public string $htmlUrl,
        public ?CarbonImmutable $pushedAt,
    ) {}

    /**
     * Costruisce il DTO dalla risposta JSON dell'API GitHub.
     *
     * @param array<string, mixed> $payload Oggetto repository restituito da GitHub.
     *
     * @return self
     */
    public static function fromApi(array $payload): self
    {
        return new self(
            githubId: (int) $payload['id'],
            owner: (string) $payload['owner']['login'],
            name: (string) $payload['name'],
            fullName: (string) $payload['full_name'],
            description: $payload['description'] ?? null,
            isPrivate: (bool) ($payload['private'] ?? false),
            isArchived: (bool) ($payload['archived'] ?? false),
            language: $payload['language'] ?? null,
            defaultBranch: (string) ($payload['default_branch'] ?? 'main'),
            htmlUrl: (string) $payload['html_url'],
            pushedAt: isset($payload['pushed_at']) ? CarbonImmutable::parse($payload['pushed_at']) : null,
        );
    }
}
