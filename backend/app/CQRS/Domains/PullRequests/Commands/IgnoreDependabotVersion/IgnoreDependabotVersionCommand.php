<?php

namespace App\CQRS\Domains\PullRequests\Commands\IgnoreDependabotVersion;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che chiede a Dependabot di ignorare la versione proposta (major o minor).
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: commenta su GitHub, senza scritture.
 */
#[WithoutTransaction]
#[CommandHandler(IgnoreDependabotVersionCommandHandler::class)]
#[CommandValidator(IgnoreDependabotVersionCommandValidator::class)]
readonly class IgnoreDependabotVersionCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param list<int> $pullRequestIds Pull request di Dependabot.
     */
    public function __construct(
        public array $pullRequestIds,
    ) {}
}
